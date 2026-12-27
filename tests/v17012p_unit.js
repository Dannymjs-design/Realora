// 1.70.12 (p) — basketball's period picks: 1Q / 1H / 2H / 4Q by league, measured shares and spreads, men's college halves only. The
// owner (Dec 21 2026): "NBA, WNBA, Women's CBB (4 quarters): Enable 1Q, 1H, 2H, and 4Q. Men's CBB (two 20-minute halves): Enable 1H and
// 2H ONLY. Explicitly gate 1Q and 4Q off in the model, UI, and Claude prompts … Fit empirical quarter/half scoring shares and variance …
// rather than dividing full-game projections evenly". Checks, each failing on 1.70.10 (dce1821) or marked (guard):
//   1. PRD / PRD_LG as written against a copy here (measured offline on Real's finals — the numbers the release ships);
//   2. the gate by league at every layer: the model (prdSplit), the rows (genLines), the drawing (prdBoxHtml), the words (prdBrief,
//      prdPicksLine) and the answer (prdGate: a made-up men's college answer full of quarter rows, picks and reads — none survives);
//   3. the measured spread: a basketball half's or quarter's price moves as PRD's ratio says, a part that ends the game eased to 1 in its
//      last 2:00; guards: the whole game's prices on a grid of states are 1.70.10's to the last digit, and the NFL's, the NHL's and
//      soccer's part prices are 1.70.10's;
//   4. the rows: a period with no period_points row takes the measured split; the reading's own row comes first; the winner row;
//   5. the visibility table by moment and league;
//   6. grading: a level part's winner is the stake back; overtime as the tracker settles it (a half counts it; since 1.79.0 a 4th
//      quarter stops at regulation — as 1.70.10 settles a regulation-only 4th-quarter line; a guard: the panel's period lines are graded as
//      every part card is).
//   node tests/v17012p_unit.js   (RP_FILE=<another copy> runs it against that copy)
'use strict';
const fs = require('fs'), path = require('path');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const BASE_REF = 'dce1821', BASE_SRC = gitShow(BASE_REF);
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } check(what, !!r[0], r[1]); };
const has = (src, n) => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(src);
const NAMES = ['prdNoLeg', 'multiLegs', 'multiTop', 'prdInBox', 'cur', 'trackPick', 'supportOf', 'genLines', 'genKind', 'prdSplit', 'prdBrief', 'prdPicksLine', 'prdGate', 'prdVis', 'prdBoxHtml', 'prdRatio', 'marSpreadK', 'PRD', 'PRD_LG', 'gradeGen', 'settings', 'cardsHtml', 'mbToggle', 'mbLoad', 'mbHtml', 'view'];
const L1 = s => load(NAMES.filter(n => has(s, n)), { settings: { minConf: 75, totalsHigh: true, learn: true } }, { src: s });
const S = L1(SRC), B = BASE_SRC ? L1(BASE_SRC) : null;
for (const n of NAMES) if (!(n in S)) S[n] = /^[A-Z_]+$/.test(n) ? undefined : () => null; // (a copy without a piece — RP_FILE=1.70.10 —: its checks wrong, never the file stopped)

// ---------- 1. the constants, as measured (a copy: a change to PRD needs this copy changed with it)
const COPY = {
  nba: { n: 279, otE: 1.2, k: { Q1: 0.2502, Q2: 0.253, Q3: 0.2561, Q4: 0.2408, H1: 0.5031, H2: 0.4969 } /* (fix round 3: back to the tuning games' own Q3 / Q4 — the even split of stage 2b taken back) */, c: { Q1: 0.24, Q2: 0.34, Q3: 0.24, Q4: 0.18, H1: 0.58, H2: 0.42 }, rM: { Q1: 1.52, H1: 1.42, H2: 1.27, Q4: 1.32 }, rT: { Q1: 0.75, H1: 0.82, H2: 0.87, Q4: 0.8 } },
  wnba: { n: 161, otE: 1.42, k: { Q1: 0.2562, Q2: 0.2415, Q3: 0.2529, Q4: 0.2494, H1: 0.4977, H2: 0.5023 }, c: { Q1: 0.24, Q2: 0.34, Q3: 0.24, Q4: 0.18, H1: 0.58, H2: 0.42 }, rM: { Q1: 1.25, H1: 1.31, H2: 1.22, Q4: 1.26 }, rT: { Q1: 1.03, H1: 1.07, H2: 1.08, Q4: 1.04 } },
  ncaaw: { n: 130, otE: 0, k: { Q1: 0.2408, Q2: 0.2449, Q3: 0.2641, Q4: 0.2502, H1: 0.4857, H2: 0.5143 }, c: { Q1: 0.24, Q2: 0.34, Q3: 0.24, Q4: 0.18, H1: 0.58, H2: 0.42 }, rM: { Q1: 1.35, H1: 1.4, H2: 1.29, Q4: 1.17 }, rT: { Q1: 1.03, H1: 1.16, H2: 1.08, Q4: 1.02 } },
  ncaam: { n: 185, otE: 0.46, k: { H1: 0.4795, H2: 0.5205 }, c: { H1: 0.5646, H2: 0.4354 }, rM: { H1: 1.52, H2: 1.39 }, rT: { H1: 0.93, H2: 0.93 } },
};
T('1. PRD_LG: the NBA, the WNBA and women\'s college 1Q / 1H / 2H / 4Q; men\'s college 1H / 2H only; no other sport', () => [JSON.stringify(S.PRD_LG) === JSON.stringify({ nba: ['Q1', 'H1', 'H2', 'Q4'], wnba: ['Q1', 'H1', 'H2', 'Q4'], ncaaw: ['Q1', 'H1', 'H2', 'Q4'], ncaam: ['H1', 'H2'] }), S.PRD_LG]);
for (const [sp, c] of Object.entries(COPY)) T(`1. PRD.${sp} as measured (games, overtime points, shares, margin shares, the spread ratios)`, () => { const P = S.PRD && S.PRD[sp]; return [!!P && P.n === c.n && P.otE === c.otE && JSON.stringify(P.k) === JSON.stringify(c.k) && JSON.stringify(P.c) === JSON.stringify(c.c) && Object.entries(c.rM).every(([k, v]) => P.r.M[k] === v) && Object.entries(c.rT).every(([k, v]) => P.r.T[k] === v), P]; });
T('1. the shares add up: Q1–Q4 to 1 (within rounding) and H1 = Q1 + Q2; a league\'s margin shares to 1', () => [Object.entries(COPY).every(([sp, c]) => { const k = S.PRD[sp].k, m = S.PRD[sp].c; return (k.Q1 == null || (Math.abs(k.Q1 + k.Q2 + k.Q3 + k.Q4 - 1) < 0.002 && Math.abs(k.H1 - k.Q1 - k.Q2) < 0.0002)) && Math.abs(k.H1 + k.H2 - 1) < 0.002 && Math.abs(m.H1 + m.H2 - 1) < 0.002; }), null]);

// ---------- 2. the gate at every layer
T('2. the model: men\'s college\'s split holds H1 / H2 only — never a quarter (prdSplit, all parts asked too)', () => { const a = S.prdSplit('ncaam', 70, 76), b = S.prdSplit('ncaam', 70, 76, true); return [JSON.stringify(Object.keys(a)) === '["H1","H2"]' && JSON.stringify(Object.keys(b)) === '["H1","H2"]', [a, b]]; });
T('2. the model: a four-quarter league\'s split: its periods, and the shares not a ÷2 / ÷4 (women\'s college 64–70: Q3 26.4 % of regulation, not 25 %; the NBA\'s 4Q 24.1 % — the tuning games\' own, fix round 3)', () => { const a = S.prdSplit('ncaaw', 64, 70, true), T0 = 134, n = S.prdSplit('nba', 110, 118); return [JSON.stringify(Object.keys(S.prdSplit('nba', 110, 118))) === '["Q1","H1","H2","Q4"]' && Math.abs(a.Q3.a + a.Q3.h - 0.2641 * T0) < 0.11 && Math.abs(a.Q3.a + a.Q3.h - T0 / 4) > 1.5 && Math.abs(n.Q4.a + n.Q4.h - 0.2408 * (228 - 1.2)) < 0.11, [a, n]]; }); // (1.79.0 moved this pin back: a 4th quarter stops at regulation — the owner, "Exclude OT for 4Q lines (keep OT included for 2H)" —, so its row is its regulation share alone, without the mean overtime points) (1.70.12, fix round 1 — review M's m-1 moved this pin: the 4th quarter carries the league's mean overtime points, 1.2, on top of its regulation share; fix round 3: the tuning games' 24.08 %)
const names = { a: ['BOS', 'Celtics'], h: ['DET', 'Pistons'] };
const kickOf = sport => ({ id: 1, sport, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true });
const genOf = (X, sport, pred) => { const rec = { sport, label: 'BOS @ DET', names, kind: 'pre', frac: 1, fracRaw: 1, live: null, pred }, k = kickOf(sport); Object.assign(X.cur, { sport, game: null, liveBox: null, liveTeamBox: null, preds: {} });
  return X.genLines(pred, { sport, names, live: null, T: 75, fracRaw: 1, support: (t, p, a) => X.supportOf(t, p, a, rec, k, null), track: (t, p) => X.trackPick(t, p, rec, k, null), at: pts => { const r2 = { ...rec, pred: { ...pred, projected_points: pts } }; return { support: t => X.supportOf(t, false, false, r2, k, null), track: t => X.trackPick(t, false, r2, k, null) }; } }); };
const PRED = (pa, ph, pp = []) => ({ projected_points: { away: pa, home: ph }, period_points: pp, team_picks: [], player_props: [], player_projections: [], market_reads: [], team_stats: [] });
{
  const gm = genOf(S, 'ncaam', PRED(66, 80, [{ period: 'Q1', away: 15, home: 20 }, { period: 'Q2', away: 16, home: 20 }])), mk = (gm?.team || []).map(t => t.market);
  T('2. the rows: men\'s college makes no quarter line — even from quarter rows Claude wrote — and its halves come from the measured split', () => [mk.length > 4 && !mk.some(m => /quarter/i.test(m)) && mk.some(m => /^1st Half /.test(m)) && mk.some(m => /^2nd Half /.test(m)) && JSON.stringify(Object.keys(gm.prd || {})) === '["H1","H2"]', { mk, prd: gm && gm.prd }]);
  const gn = genOf(S, 'nba', PRED(108, 118));
  T('2. the rows: the NBA with no period_points: each of 1Q / 1H / 2H / 4Q has its total, both sides\' totals, its spread and its winner (fails on 1.70.10: no rows, no lines)', () => { const m = (gn?.team || []).map(t => t.market), need = ['1st Quarter', '1st Half', '2nd Half', '4th Quarter'].every(p => m.includes(`${p} Total`) && m.includes(`${p} BOS Team Total`) && m.includes(`${p} DET Team Total`) && m.includes(`${p} Spread`) && m.includes(`${p} Winner`)); return [need && !m.some(x => /^(2nd|3rd) Quarter/.test(x)), m]; });
  T('2. the drawing: men\'s college\'s Periods box names halves only', () => { const r = { sport: 'ncaam', names, gen: gm, at: 1 }; S.cur.game = null; S.cur.sport = 'ncaam'; const h = S.prdBoxHtml(r); return [/1st half/.test(h) && /2nd half/.test(h) && !/quarter/i.test(h), h.slice(0, 400)]; });
  // (1.70.12, fix round 1 — review U's P4 moved this pin: the periods in the order they are played, the 2nd half lit in its place)
  T('2. the drawing: the NBA\'s box before the tip — 1Q, 1H, 2H (lit), 4Q in the order they are played; its lines at the bar, no odds', () => { const r = { sport: 'nba', names, gen: gn, at: 1 }; S.cur.game = null; S.cur.sport = 'nba'; const h = S.prdBoxHtml(r), o = ['1st quarter', '1st half', '2nd half', '4th quarter'].map(x => h.indexOf(`<b>${x}</b>`)); return [o.every((v, i) => v > 0 && (i === 0 || v > o[i - 1])) && /class="prr hi" title="Overtime counts, as the panel settles a 2nd-half line on the score"><b>2nd half/.test(h) && /class="prr" title="Regulation only: overtime is no part of a 4th-quarter line, as the panel settles it"><b>4th quarter/.test(h) /* (1.79.0: the 2nd half's title names the 2nd half only; the 4th quarter's says it is regulation's) */ && /class="prl"/.test(h) && !/odds\b(?! —| ")/.test(h.replace('no odds', '')), h.slice(0, 600)]; });
}
{
  let h = ''; try { const gn = genOf(S, 'nba', PRED(108, 118)), r = { sport: 'nba', names, gen: gn, at: 1 };
    S.cur.game = { id: 1, sport: 'nba', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 56, homeTeamScore: 60, awayTeamId: 1, homeTeamId: 2 }; S.cur.sport = 'nba'; S.cur.livePeriods = []; S.cur.liveBox = [];
    h = String(S.prdBoxHtml(r)); } catch (e) { h = `threw: ${e.message}`; } S.cur.game = null;
  T('2. the drawing at halftime: the 2nd half lit, then the 4th — the 1st quarter and half gone — each with its lines at the bar priced now (its safer line as its card prices it)', () => [/class="prr hi" title="Overtime counts[^"]*"><b>2nd half<\/b>/.test(h) && h.indexOf('<b>4th quarter</b>') > h.indexOf('<b>2nd half</b>') && !/1st (quarter|half)<\/b>/.test(h) && (h.match(/class="prl"/g) || []).length >= 2, h.slice(0, 700)]);
}
T('2. the words: men\'s college\'s section — two halves, "write no quarter row (Q1–Q4)", no other Q1–Q4; the picks line — "make no quarter pick"', () => { const b = S.prdBrief('ncaam', { A: 'GONZ', H: 'UCLA', a: 76.9, h: 79.4 }), l = S.prdPicksLine('ncaam'); return [/two 20-minute halves, no quarters/.test(b) && b.split(/\bQ[1-4]\b/).length - 1 === 2 && /write no quarter row \(Q1–Q4\)/.test(b) && /make no quarter pick/.test(l) && !/\bQ[1-4]\b/.test(l), { b, l }]; });
T('2. the words: a four-quarter league\'s section and line name its quarters; none for another sport', () => [/Q1 25\.0% · Q2 25\.3% · Q3 25\.6% · Q4 24\.1% of regulation's \(1st half 50\.3%, 2nd half 49\.7%\)/.test(S.prdBrief('nba', null)) && /a quarter's total/.test(S.prdPicksLine('ncaaw')) && S.prdBrief('nfl', null) === '' && S.prdPicksLine('nhl') === '' && S.prdBrief('soccer') === '', S.prdBrief('nba', null).slice(0, 300)]);
{
  const ans = { period_points: [{ period: 'H1', away: 30, home: 36 }, { period: 'Q1', away: 15, home: 18 }, { period: '2nd quarter', away: 15, home: 18 }, { period: 'H2', away: 36, home: 40 }], team_picks: [{ market: '1st Quarter Total', pick: 'Over 30.5' }, { market: '1st Half Total', pick: 'Over 64.5' }, { market: 'Q4 Spread', pick: 'UCLA -2.5' }, { market: '4th Quarter Winner', pick: 'UCLA' }, { market: 'Moneyline', pick: 'UCLA' }], market_reads: [{ market: 'UCLA to win the 3rd quarter', probability: 55 }, { market: 'Overtime', probability: 5 }] };
  const c = S.prdGate(ans, 'ncaam') || {};
  T('2. the answer: a men\'s college answer full of quarters — every quarter row, pick and read dropped, the halves and the rest kept, counted', () => [JSON.stringify(ans.period_points.map(x => x.period)) === '["H1","H2"]' && JSON.stringify(ans.team_picks.map(x => x.market)) === '["1st Half Total","Moneyline"]' && JSON.stringify(ans.market_reads.map(x => x.market)) === '["Overtime"]' && c.pp === 2 && c.tp === 3 && c.mr === 1, { ans, c }]);
  const a2 = { period_points: [{ period: 'Q1', away: 26, home: 28 }], team_picks: [{ market: '1st Quarter Total', pick: 'Over 50.5' }], market_reads: [] }, c2 = S.prdGate(a2, 'nba') || {}, c3 = S.prdGate({ period_points: [{ period: 'Q1', away: 1, home: 1 }] }, 'nfl') || {};
  T('2. (guard) the answer: the NBA\'s quarters and another sport\'s answer untouched', () => [a2.period_points.length === 1 && a2.team_picks.length === 1 && c2.pp + c2.tp + c2.mr === 0 && c3.pp === 0, [c2, c3]]);
}

// ---------- 3. the measured spread
const live = (sport, o) => ({ id: 1, sport, status: 'inprogress', period: 1, timeRemainingMinutes: { nba: 12, wnba: 10, ncaaw: 10, ncaam: 20, nfl: 15, ncaaf: 15, nhl: 20 }[sport] || 45, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2, ...o });
const recOf = (sport, pa, ph) => ({ sport, label: 'BOS @ DET', names, kind: 'pre', frac: 1, fracRaw: 1, pred: { projected_points: { away: pa, home: ph } } });
const price = (X, t, sport, g, pts = [108, 118], o) => { Object.assign(X.cur, { sport, game: g, livePeriods: g.rows || [], liveBox: [], liveTeamBox: [], preds: {} }); const r = X.trackPick({ team: 'game', counts: 'score', confidence: 50, reason: '', ...t }, false, recOf(sport, pts[0], pts[1]), g, [], ...(o ? [o] : [])); return r && Number.isFinite(r.p) ? r.p : null; };
const zq = p => { let lo = -9, hi = 9; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2, c = 0.5 * (1 + erf(m / Math.SQRT2)); if (c < p) lo = m; else hi = m; } return (lo + hi) / 2; };
function erf(x) { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; }
const sdOf = (X, sport, part, g, side) => { const a = price(X, { market: `${part} Spread`, pick: `${side} -0.5`, team: side }, sport, g), b = price(X, { market: `${part} Spread`, pick: `${side} -5.5`, team: side }, sport, g); return a != null && b != null ? 5 / (zq(a) - zq(b)) : null; };
if (B) {
  for (const [sp, part, r] of [['nba', '1st Quarter', 1.52], ['nba', '1st Half', 1.42], ['ncaam', '1st Half', 1.52], ['ncaaw', '1st Quarter', 1.35], ['wnba', '1st Half', 1.31]]) {
    const g = live(sp), a = sdOf(S, sp, part, g, 'DET'), b = sdOf(B, sp, part, g, 'DET');
    T(`3. ${sp} ${part} spread at the tip: its margin's spread × ${r} of 1.70.10's (the measured ratio — fails on 1.70.10)`, () => [a && b && Math.abs(a / b - r) < 0.02, { now: a, was: b, ratio: a && b && a / b }]);
  }
  { const g = live('nba', { period: 4, timeRemainingMinutes: 6, awayTeamScore: 80, homeTeamScore: 79, rows: [{ sequence: 1, awayTeamScore: 25, homeTeamScore: 25 }, { sequence: 2, awayTeamScore: 27, homeTeamScore: 26 }, { sequence: 3, awayTeamScore: 20, homeTeamScore: 20 }, { sequence: 4, awayTeamScore: 8, homeTeamScore: 8 }] }), a = sdOf(S, 'nba', '4th Quarter', g, 'DET'), b = sdOf(B, 'nba', '4th Quarter Regulation', g, 'DET') /* (1.79.0: a 4th quarter stops at regulation, so 1.70.10's own regulation-only 4th-quarter line is what it is measured against — no overtime mixture in either) */, g2 = live('nba', { period: 4, timeRemainingMinutes: 1, timeRemainingSeconds: 30, awayTeamScore: 96, homeTeamScore: 95, rows: [{ sequence: 1, awayTeamScore: 25, homeTeamScore: 25 }, { sequence: 2, awayTeamScore: 27, homeTeamScore: 26 }, { sequence: 3, awayTeamScore: 20, homeTeamScore: 20 }, { sequence: 4, awayTeamScore: 24, homeTeamScore: 24 }] }), LV = '  function lvlEnd(sp, M, s0, pN, ot = false) {', SL = SRC.includes(LV) ? L1(SRC.replace(LV, `${LV} return pN;`)) : S /* (1.79.0, the merge: a 4th that didn't begin level takes the game's measured level end too, inside 2:00 — a chance across it is no longer the spread's alone, so the spread is read here with that one piece off; its own checks are tests/v1790mg_unit.js's d) */, a2 = sdOf(SL, 'nba', '4th Quarter', g2, 'DET'), b2 = sdOf(B, 'nba', '4th Quarter Regulation', g2, 'DET'), g3 = live('nba', { period: 4, timeRemainingMinutes: 3 });
    T('3. the 4th quarter (a part that ends regulation — 1.79.0: against 1.70.10\'s regulation-only 4th quarter): the ratio through it, eased out late (the late-game terms as 1.70.10 measured them; 1.79.0 XS: a margin over the rest of the game from 2:00 to 0:30 — MAR_FADE, measured —, the totals\' and a side\'s from 4:00 to 2:00 as before — PRD_FADE, prdRatio)', () => [a / b > 1.25 && (typeof S.marSpreadK === 'function' && S.marSpreadK('nba', 0.5) > 1 ? a2 / b2 > 1.03 && a2 / b2 < 1.1 : Math.abs(a2 / b2 - 1) < 0.005) && Math.abs(S.prdRatio('nba', '4th quarter', 'tot', 180, true) - 0.9) < 0.001 && Math.abs(S.prdRatio('nba', '4th quarter', 'mar', 180, true) - 1.16) < 0.001 && S.prdRatio('nba', '1st quarter', 'mar', 60, false) === 1.52, { at6: a / b, at1_30: a2 / b2, g3: !!g3 }]); }
  T('3. prdRatio: 1 for the whole game, the rest of the game, another sport, a quarter in men\'s college', () => [S.prdRatio('nba', undefined, 'mar', 100, true) === 1 && S.prdRatio('nba', 'rest of the game', 'mar', 100, true) === 1 && S.prdRatio('nfl', '1st half', 'mar', 100, false) === 1 && S.prdRatio('ncaam', '1st quarter', 'mar', 100, false) === 1, null]);
  // guards: the whole game on a grid of states — 1.70.10's to the last digit
  const grid = [], bad = [], S0 = L1(require('./_xs').noOtRamp(require('./_xs').noMarK(SRC)) /* (the review's fix round, B-3 and B-7: the overtime's way in and the range near level off too — tests/v1790m2_unit.js 7d, 7h) */); // (1.79.0 XS: the whole game's margin at its measured spread in play off — the one thing that has moved it since; its own checks are tests/v1790xs_unit.js)
  for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw']) for (const [per, m, a, h] of [[1, 12, 0, 0], [1, 5, 12, 9], [2, 0, 50, 48], [2, 8, 70, 66], [3, 4, 75, 80], [4, 1, 98, 99]]) {
    if (sp === 'ncaam' && per > 2) continue; if (sp !== 'nba' && m > 10) continue;
    const g = live(sp, { period: per, timeRemainingMinutes: m, awayTeamScore: a, homeTeamScore: h });
    for (const t of [{ market: 'Total Points', pick: 'Under 199.5' }, { market: 'Total Points', pick: 'Over 155.5' }, { market: 'Spread', pick: 'DET -3.5', team: 'DET' }, { market: 'Moneyline', pick: 'BOS', team: 'BOS' }, { market: 'DET Team Total', pick: 'Over 80.5', team: 'DET' }, { market: 'Spread', pick: 'BOS +7.5', team: 'BOS' }]) {
      // (1.79.0: college's rest is learnt from the game in another form — glLearn, tests/v1790m2_unit.js —, so college is compared with nothing learnt in either build: the parts' spread still never touches the whole game)
      const nl = sp.startsWith('ncaa') ? { noLearn: true } : undefined, p1 = price(S0, t, sp, g, undefined, nl), p0 = price(B, t, sp, g, undefined, nl); grid.push(1); if (p1 !== p0) bad.push([sp, per, m, t.market, t.pick, p1, p0]);
    }
  }
  T(`3. (guard) the whole game — totals, spreads, the moneyline, a team's total — on ${grid.length} basketball states: 1.70.10's to the last digit`, () => [!bad.length && grid.length > 100, bad.slice(0, 5)]);
  const bad2 = [], SN = L1(require('./_fbc').noFb(require('./_soc').noSoc(SRC))); // (soccer's and football's own clocks aside)
  for (const [sp, part, g] of [['nfl', '1st Half', live('nfl', { period: 2, timeRemainingMinutes: 6, awayTeamScore: 7, homeTeamScore: 3 })], ['ncaaf', '4th Quarter', live('ncaaf', { period: 3, timeRemainingMinutes: 2, awayTeamScore: 14, homeTeamScore: 17 })], ['nhl', '2nd Period', live('nhl', { period: 1, timeRemainingMinutes: 8, awayTeamScore: 1, homeTeamScore: 0 })], ['soccer', '1st Half', live('soccer', { period: 1, timeRemainingMinutes: 30 })]]) {
    const pts = sp === 'nhl' || sp === 'soccer' ? [1.3, 1.6] : [21, 24];
    for (const t of [{ market: `${part} Total`, pick: 'Over 1.5' }, { market: `${part} Spread`, pick: 'DET -0.5', team: 'DET' }, { market: `${part} DET Team Total`, pick: 'Over 0.5', team: 'DET' }]) { const p1 = price(sp === 'nhl' ? S : SN, t, sp, g, pts), p0 = price(B, t, sp, g, pts); if (p1 !== p0 || p1 == null) bad2.push([sp, t.market, p1, p0]); }
  }
  T('3. (guard) the NFL\'s, college football\'s, the NHL\'s and soccer\'s part prices: 1.70.10\'s to the last digit', () => [!bad2.length, bad2]);
} else noHistory(check, BASE_REF, 'the part and whole-game prices against 1.70.10');

// ---------- 4. the rows: the reading's own row first, the split where it has none
{
  const g1 = genOf(S, 'nba', PRED(108, 118, [{ period: 'Q1', away: 20, home: 34 }, { period: 'Q2', away: 27, home: 28 }]));
  T('4. a period with the reading\'s own row keeps it (Q1 20–34, the 1st half from Q1 + Q2), one with none takes the measured split (2H, 4Q)', () => { const z = g1 && g1.prd; return [!!z && z.Q1[0] === 20 && z.Q1[1] === 34 && z.Q1[2] === 'c' && z.H1[0] === 47 && z.H1[2] === 'c' && z.H2[2] === 'm' && z.Q4[2] === 'm', z]; });
  const w = (g1?.team || []).find(t => t.market === '1st Quarter Winner');
  T('4. the winner row: the side ahead in its row, "a level quarter gives the stake back", its own kind (score:1st quarter winner)', () => [!!w && w.pick === 'DET' && /stake back — about 1 time in 18/.test(w.against) && S.genKind(w, false) === 'score:1st quarter winner', w]);
}

// ---------- 5. the visibility table
{
  // (1.70.12, fix round 1 — review U's P4 moved these pins: before the tip in the order played — Q1, H1, H2, Q4 / H1, H2 —, the 2nd half lit in its place)
  const g = o => live('nba', o), V = (sp, G) => { const v = S.prdVis(sp, G) || { show: ["?"] }; return `${v.show.join(',')}${v.hi ? `|${v.hi}` : ''}`; };
  const want = [['before the tip', 'nba', { status: 'scheduled' }, 'Q1,H1,H2,Q4|H2'], ['live at the tip, 12:00', 'nba', g({}), 'Q1,H1,H2,Q4|H2'], ['1st quarter 8:00', 'nba', g({ timeRemainingMinutes: 8 }), 'H2,Q4'], ['end of the 1st', 'nba', g({ timeRemainingMinutes: 0, periodName: 'End 1st' }), 'H2,Q4'], ['2nd quarter', 'nba', g({ period: 2, timeRemainingMinutes: 6 }), 'H2,Q4'], ['halftime', 'nba', g({ period: 2, timeRemainingMinutes: 0, periodName: 'Halftime' }), 'H2,Q4|H2'], ['the 3rd at 12:00 (Real\'s break)', 'nba', g({ period: 3 }), 'H2,Q4|H2'], ['3rd quarter', 'nba', g({ period: 3, timeRemainingMinutes: 5 }), 'Q4'], ['end of the 3rd', 'nba', g({ period: 3, timeRemainingMinutes: 0, periodName: 'End 3rd' }), 'Q4|Q4'], ['4th quarter', 'nba', g({ period: 4, timeRemainingMinutes: 9 }), ''], ['overtime', 'nba', g({ period: 5, timeRemainingMinutes: 3 }), ''], ['final', 'nba', { status: 'final', isClosed: true, period: 4 }, ''],
    ['before the tip', 'ncaam', { status: 'scheduled' }, 'H1,H2|H2'], ['1st half', 'ncaam', live('ncaam', { timeRemainingMinutes: 12 }), 'H2'], ['halftime', 'ncaam', live('ncaam', { timeRemainingMinutes: 0, periodName: 'Halftime' }), 'H2|H2'], ['2nd half', 'ncaam', live('ncaam', { period: 2, timeRemainingMinutes: 10 }), ''], ['before the tip', 'ncaaw', { status: 'scheduled' }, 'Q1,H1,H2,Q4|H2'], ['end of the 3rd', 'wnba', live('wnba', { period: 3, timeRemainingMinutes: 0 }), 'Q4|Q4'], ['any moment', 'nfl', { status: 'scheduled' }, '']];
  const got = want.map(([m, sp, G]) => [m, sp, V(sp, G)]);
  T('5. the Periods box by the game clock — a period gone once begun; the 2nd half lit before the tip and at halftime, the 4th after three; men\'s college halves only', () => [got.every((x, i) => x[2] === want[i][3]), got.filter((x, i) => x[2] !== want[i][3])]);
}

// ---------- 5b. a period's lines: in the box until it begins, then cards and the Live board again (prdInBox — the cards' and the board's filter)
{
  let got = null;
  try {
    const gn = genOf(S, 'nba', PRED(108, 118)), r = { sport: 'nba', names, gen: gn, at: 1 }, t4 = (gn?.team || []).find(t => /^4th Quarter /.test(t.market)), t1 = (gn?.team || []).find(t => /^1st Half /.test(t.market));
    const at = G => { S.cur.game = G; return [S.prdInBox(t4, r), S.prdInBox(t1, r)]; };
    got = { half: at(live('nba', { period: 2, timeRemainingMinutes: 0, periodName: 'Halftime', awayTeamScore: 56, homeTeamScore: 60 })), q4: at(live('nba', { period: 4, timeRemainingMinutes: 9, awayTeamScore: 84, homeTeamScore: 90 })), claude: S.prdInBox({ ...t4, gen: undefined }, r) };
  } catch (e) { got = `threw: ${e.message}`; }
  S.cur.game = null;
  T('5b. a 4th-quarter line sits in the box at halftime (not a card), and is a card again once the 4th has begun; a begun 1st half\'s line never in the box; Claude\'s own pick never', () => [!!got && got.half?.[0] === true && got.half?.[1] === false && got.q4?.[0] === false && got.claude === false, got]);
}

// ---------- 5c. (stage 2c) a box row opens to its period's own cards — ☆ / ★ as a card has it; closed by default, open with a mark; tab memory
{
  let G = null;
  try {
    const gn = genOf(S, 'nba', PRED(108, 118)), r = { sport: 'nba', names, gen: gn, at: 1, label: 'BOS @ DET', kind: 'pre', pred: PRED(108, 118) };
    Object.assign(S.cur, { sport: 'nba', game: null, key: 'nba:1', data: r, preds: { pre: r }, liveBox: null, liveTeamBox: null });
    delete S.store['mine:nba:1']; S.view.prdOpen = undefined;
    const closed = String(S.prdBoxHtml(r)), k = 'nba:1|H2';
    S.view.prdOpen = { [k]: true }; const open = String(S.prdBoxHtml(r));
    const i0 = open.indexOf('<div class="prc">'), seg = i0 < 0 ? '' : open.slice(i0 + 17, open.indexOf('<div class="prr', i0) > 0 ? open.indexOf('<div class="prr', i0) : undefined);
    const own = String(S.cardsHtml({ ...r, gen: { ...gn, prd: null } }, false, [], null, null)), cards = seg.split('<div class="row').slice(1).map(x => '<div class="row' + x.replace(/<\/div>(?:<\/div>)?$/, '').replace(/<div class="sfd[\s\S]*$/, '')); // (fix round 3: a card's "Same call" fold left out — it names the calls among the cards drawn beside it, and the box draws one period's: with the NBA's tuning-game shares the 2nd half's Over 95.5 heads its own fold in the box and sits in another head's fold in the list)
    const refs = [...seg.matchAll(/data-act="mbTog" data-r="([^"]+)" data-at="1"/g)].map(m => m[1]), ref = refs[0];
    const keys0 = Object.keys(S.store).filter(x => /prd|\|H2/.test(x)), anyK = JSON.stringify(S.store).includes(k);
    const made = ref ? S.mbToggle(1, ref) : false, M = S.store['mine:nba:1'], e = M && M.l && M.l[0];
    S.view.prdOpen = undefined; const marked = String(S.prdBoxHtml(r)), strip = String(S.mbHtml());
    S.cur.game = live('nba', { period: 3, timeRemainingMinutes: 9, awayTeamScore: 56, homeTeamScore: 60, rows: [{ sequence: 1, awayTeamScore: 27, homeTeamScore: 30 }, { sequence: 2, awayTeamScore: 26, homeTeamScore: 28 }, { sequence: 3, awayTeamScore: 3, homeTeamScore: 2 }] }); S.cur.livePeriods = S.cur.game.rows;
    const later = String(S.cardsHtml(r, false, [], null, null)), strip2 = String(S.mbHtml());
    G = { closed, open, seg, own, cards, ref, refs, keys0, anyK, made, e, marked, strip, later, strip2 };
  } catch (x) { G = { err: x.stack }; }
  S.cur.game = null; if (S.view) S.view.prdOpen = undefined; delete S.store['mine:nba:1'];
  const g = G || {};
  T('5c. closed by default: each row a ▸ cards fold (data-act prdRow), no card built and no ☆ in the box (fails on 75c88a8)', () => [!!g.closed && (g.closed.match(/data-act="prdRow"/g) || []).length === 4 && /aria-expanded="false"[^>]*>▸ cards<\/button>/.test(g.closed) && !/class="prc"/.test(g.closed) && !/data-act="mbTog"/.test(g.closed), g.err || (g.closed || '').slice(0, 500)]);
  T('5c. opened: the 2nd half\'s own lines as the cards list draws them — each card word for word one of the cards\' own, ☆ and the Why line in it; ▾ on its fold; only its period (fails on 75c88a8)', () => [g.cards?.length >= 2 && g.cards.every(c => g.own.includes(c)) && /aria-expanded="true"[^>]*>▾ cards<\/button>/.test(g.open) && /class="wl">Why</.test(g.seg) && g.refs.length >= 2 && !/1st Quarter|1st Half|4th Quarter/.test(g.seg), g.err || { n: g.cards?.length, bad: (g.cards || []).filter(c => !g.own.includes(c)).map(c => c.slice(0, 200)), seg: (g.seg || '').slice(0, 300) }]);
  T('5c. the state is tab memory: a row opened (view.prdOpen) and nothing of it in storage (fails on 75c88a8: no row opens)', () => [/class="prc"/.test(g.open || '') && g.keys0.length === 0 && g.anyK === false, g.err || g.keys0]);
  T('5c. ☆ on an opened row\'s card: the same mine: entry a card\'s ☆ makes (its reading, its ref, no o flag); the row then opens by default and draws the ★ as the card\'s own chip (fails on 75c88a8)', () => [g.made === true && !!g.e && +g.e.r === 1 && g.e.ref === g.ref && !('o' in g.e) && /aria-expanded="true"[^>]*>▾ cards/.test(g.marked) && new RegExp(`<button class="mbc on" data-act="mbTog" data-r="${g.ref}"`).test(g.marked), g.err || { e: g.e, m: (g.marked || '').slice(0, 300) }]);
  // (1.83.6, moved: a card's star that is on says "★ Took it", now that a kept page is a bookmark)
  T('5c. every ★ / ☆ in the opened box is a card\'s own .mbc chip or inside .nolog — as a card has it', () => { const h = (g.marked || '').replace(/<button class="mbc[^"]*"[^>]*>(?:☆|★ Took it)<\/button>/g, ''), rest = h.replace(/<[^>]*class="[^"]*\bnolog\b[^"]*"[^>]*>[\s\S]*?<\/(?:span|div)>/g, ''); return [!!g.marked && /[★]/.test(g.marked) && !/[★☆]/.test(rest), g.err || rest.match(/.{0,80}[★☆].{0,40}/g)]; });
  T('5c. "Your bets on this game" lists the mark, priced (a %), before the tip and once the 2nd half has begun — then the line is an ordinary card, still ★', () => [/class="[^"]*nolog/.test(g.strip) && /\d+%/.test(g.strip) && /2nd Half/.test(g.strip) && /\d+%/.test(g.strip2) && /2nd Half/.test(g.strip2) && new RegExp(`<button class="mbc on" data-act="mbTog" data-r="${g.ref}"`).test(g.later), g.err || { s: (g.strip || '').slice(0, 300), s2: (g.strip2 || '').slice(0, 200) }]);
}

// ---------- 6. grading
{
  const per = [{ sequence: 1, label: '1st', awayTeamScore: 25, homeTeamScore: 25 }, { sequence: 2, label: '2nd', awayTeamScore: 28, homeTeamScore: 27 }, { sequence: 3, label: '3rd', awayTeamScore: 30, homeTeamScore: 26 }, { sequence: 4, label: '4th', awayTeamScore: 22, homeTeamScore: 27 }, { sequence: 5, label: 'OT', awayTeamScore: 10, homeTeamScore: 15 }];
  const fin = { status: 'final', isClosed: true, period: 5, periodName: 'Final/OT', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 115, homeTeamScore: 120 };
  const st = (X, t) => { Object.assign(X.cur, { sport: 'nba', livePeriods: per, game: fin }); const r = X.trackPick({ team: 'game', counts: 'score', confidence: 50, reason: '', ...t }, false, recOf('nba', 110, 116), fin, []); return r && r.done; };
  T('6. (guard) a level quarter\'s winner: the stake back (a push) — as the tracker settles a two-way part\'s winner', () => [st(S, { market: '1st Quarter Winner', pick: 'DET', team: 'DET' }) === 'push' && st(S, { market: '2nd Quarter Winner', pick: 'BOS', team: 'BOS' }) === 'won', null]);
  T('6. (guard) overtime as the tracker settles a part: the 2nd half 3rd + 4th + OT (100 → Over 99.5 won), the 4th quarter without it (1.79.0 moved this pin: 49 → Over 59.5 lost — the owner, "Exclude OT for 4Q lines (keep OT included for 2H)"); the 1st half without', () => [st(S, { market: '2nd Half Total', pick: 'Over 99.5' }) === 'won' && st(S, { market: '4th Quarter Total', pick: 'Over 59.5' }) === 'lost' && st(S, { market: '1st Half Total', pick: 'Under 105.5' }) === 'won', null]);
  if (B) T('6. (guard) every one of those settled as 1.70.10 settles it (the panel\'s period lines graded as every part card)', () => { const ts = [{ market: '1st Quarter Winner', pick: 'DET', team: 'DET' }, { market: '2nd Half Total', pick: 'Over 99.5' }, { market: '4th Quarter Total', pick: 'Over 59.5' }, { market: '4th Quarter Spread', pick: 'DET -2.5', team: 'DET' }, { market: '1st Half Total', pick: 'Under 105.5' }]; const d = ts.map(t => [st(S, t), st(B, /^4th Quarter/.test(t.market) ? { ...t, market: `${t.market} Regulation` } : t)]); return [d.every(([x, y]) => x === y && x), d]; }); // (1.79.0: a 4th quarter as 1.70.10 settles a regulation-only 4th-quarter line — the owner's rule; the rest as 1.70.10 settles them)
}
// ---------- F. fix round 1 (the lead's FIXES1.md): the reviews' findings, each failing on the build before the round (RP_FILE=<that copy>)
{
  // M m-1: a 2nd half's and a 4th quarter's rows carry the league's mean overtime points — the parts add up to the projected score
  const sum = (o, ks) => ks.reduce((t, k) => t + o[k].a + o[k].h, 0);
  const ok = ['nba', 'wnba', 'ncaaw'].every(sp => { const a = S.prdSplit(sp, 110, 118, true); return !!a && Math.abs(sum(a, ['Q1', 'Q2', 'Q3', 'Q4']) - (228 - S.PRD[sp].otE)) < 0.25 && Math.abs(sum(a, ['H1', 'H2']) - 228) < 0.25; }) /* (1.79.0: the quarters add up to the projected score less the mean overtime points — a 4th quarter stops at regulation; the halves to the whole, the 2nd half carrying the overtime) */, m = S.prdSplit('ncaam', 70, 76);
  T('F m-1. the measured split adds up to the projected score: H1 + H2 = 228 and Q1 + Q2 + Q3 + Q4 = 228 less the mean overtime points (the NBA, the WNBA, women\'s college); men\'s college H1 + H2 = 146 — the 2nd half carries the mean overtime points it is settled with, the 4th quarter none (1.79.0)', () => [ok && !!m && Math.abs(m.H1.a + m.H1.h + m.H2.a + m.H2.h - 146) < 0.15, [S.prdSplit('nba', 110, 118, true), m]]);
  const nb = S.prdSplit('nba', 110, 118, true), Tr = 228 - 1.2;
  T('F m-1. …the 1st quarter and the 1st half on regulation alone (the NBA\'s Q1 25.02 % of 226.8); the 4th quarter 24.08 % of it (fix round 3; 1.79.0: no + 1.2 — regulation only)', () => [!!nb && Math.abs(nb.Q1.a + nb.Q1.h - 0.2502 * Tr) < 0.11 && Math.abs(nb.Q4.a + nb.Q4.h - 0.2408 * Tr) < 0.11, nb]);
  // M m-1: the words to Claude unchanged — the "Tonight" line is the regulation split (I-2's goldens pin it)
  // M n-6: the gate reads "Qtr" forms
  const pr = { period_points: [{ period: 'H1', away: 30, home: 32 }], team_picks: [{ market: '1st Qtr Total', pick: 'Over 30.5' }, { market: 'Q-1 Spread', pick: 'DET -1.5' }, { market: '1st Half Total', pick: 'Over 70.5' }], market_reads: [{ market: 'DET to lead after the 3rd qtr' }] };
  const c = S.prdGate(JSON.parse(JSON.stringify(pr)), 'ncaam');
  T('F n-6. men\'s college\'s gate reads "1st Qtr", "Q-1" and "qtr" too (two picks and a read dropped, the 1st half kept)', () => [!!c && c.tp === 2 && c.mr === 1 && c.pp === 0, c]);
  // U P5: "· OT counts" visible on the 2nd-half and 4th-quarter rows; men's college on its 2nd half only, no "quarter" in its box
  S.cur.game = null; S.cur.sport = 'nba'; const hn = S.prdBoxHtml({ sport: 'nba', names, gen: genOf(S, 'nba', PRED(108, 118)), at: 1 }); S.cur.sport = 'ncaam'; const hm = S.prdBoxHtml({ sport: 'ncaam', names, gen: genOf(S, 'ncaam', PRED(66, 80)), at: 1 }); S.cur.sport = 'nba';
  const row = (h, nm) => (h.match(new RegExp(`<b>${nm}</b>[^]*?(?=<div class="prr|$)`)) || [''])[0];
  T('F P5. "· OT counts" in the row itself (a phone has no hover): the NBA\'s 2nd half, not its 1st quarter or 1st half — its 4th quarter "· no OT" (1.79.0); men\'s college\'s 2nd half, and no "quarter" in its box', () => [/· OT counts/.test(row(hn, '2nd half')) && /· no OT/.test(row(hn, '4th quarter')) && !/OT counts/.test(row(hn, '4th quarter')) && !/OT counts/.test(row(hn, '1st quarter')) && !/OT counts/.test(row(hn, '1st half')) && /· OT counts/.test(row(hm, '2nd half')) && !/OT counts/.test(row(hm, '1st half')) && !/quarter/i.test(hm.replace(/<[^>]+>/g, ' ')), [hn.length, hm.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300)]]);
  // U P6: in play a spread's / winner's chip once shown stays until 2 points under the bar; a total's never
  let p6 = null;
  try {
    const mc = S.settings.minConf; S.settings.minConf = 60; if (S.view) S.view.prdOpen = { 'nba:1|H2': false, 'nba:1|Q4': false };
    const gn = genOf(S, 'nba', PRED(108, 118)), r = { sport: 'nba', names, gen: gn, at: 1, label: 'BOS @ DET', kind: 'pre', pred: PRED(108, 118) };
    const G = live('nba', { period: 2, timeRemainingMinutes: 0, periodName: 'Halftime', awayTeamScore: 56, homeTeamScore: 60 });
    Object.assign(S.cur, { sport: 'nba', key: 'nba:1', game: G, data: r, preds: { pre: r, live: null, half: null, live2: null }, livePeriods: [], liveBox: [], liveTeamBox: [], liveInjuries: [] });
    const t = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), at = bar => { S.settings.minConf = bar; return t(S.prdBoxHtml(r)); };
    const a = at(60), spC = +((/BOS \+13\.5 · (\d+)%/.exec(a) || [])[1]), toC = +((/Over 97\.5 · (\d+)%/.exec(a) || [])[1]);
    p6 = { spC, toC, held: at(spC + 1), gone: at(spC + 3), back: at(spC + 1) }; S.settings.minConf = toC; const tShown = t(S.prdBoxHtml(r)); S.settings.minConf = toC + 1; p6.tot = [tShown, t(S.prdBoxHtml(r))];
    S.settings.minConf = mc; S.cur.game = null; if (S.view) S.view.prdOpen = undefined;
  } catch (e) { p6 = `threw: ${e.message}`; }
  // U-N2 (fix round 4): the hold by the period and the kind of line — the chip moving from its line to another (its safer line, or the panel's
  //  own line moved) keeps its hold
  let n2 = null;
  try {
    const mc = S.settings.minConf; if (S.view) S.view.prdOpen = { 'nba:1|H2': false, 'nba:1|Q4': false };
    const gn = genOf(S, 'nba', PRED(108, 118)), r = { sport: 'nba', names, gen: gn, at: 1, label: 'BOS @ DET', kind: 'pre', pred: PRED(108, 118) };
    const G = live('nba', { period: 2, timeRemainingMinutes: 0, periodName: 'Halftime', awayTeamScore: 56, homeTeamScore: 60 });
    Object.assign(S.cur, { sport: 'nba', key: 'nba:1', game: G, data: r, preds: { pre: r, live: null, half: null, live2: null }, livePeriods: [], liveBox: [], liveTeamBox: [], liveInjuries: [] });
    const t = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    S.settings.minConf = 60; const a0 = t(S.prdBoxHtml(r)), c0 = +((/BOS \+13\.5 · (\d+)%/.exec(a0) || [])[1]);
    const ln = (r.gen.team || []).find(x => /2nd Half Spread/i.test(x.market) && /BOS \+13\.5/.test(x.alt_pick));
    if (ln) ln.alt_pick = 'BOS +13'; // (the chip's line — the spread's safer line — moves, as the panel's own safer line does)
    S.settings.minConf = c0; const a1 = t(S.prdBoxHtml(r)), c1 = +((/BOS \+13 · (\d+)%/.exec(a1) || [])[1]);
    n2 = { c0, c1, found: !!ln };
    S.settings.minConf = mc; S.cur.game = null; if (S.view) S.view.prdOpen = undefined;
  } catch (e) { n2 = `threw: ${e.message}`; }
  T('F U-N2. the chip held through a change of its line: BOS +13.5 shown at 80 %, its line moved to BOS +13 (79 %) with the bar at 80 — still shown, its hold by the period and the kind of line (before: keyed by the words, gone)', () => [!!n2 && n2.found && n2.c0 >= 61 && Number.isFinite(n2.c1) && n2.c1 < n2.c0 && n2.c1 >= n2.c0 - 2, n2]);
  T('F P6. in play a spread chip once shown (BOS +13.5) stays 1 point under the bar, goes 3 under, and stays gone back 1 under; a total\'s chip (Over 97.5; 95.5 until 1.84.16, when the likely range stopped being a gate) goes at once 1 under — the totals\' bar is the owner\'s rule', () => [!!p6 && p6.spC > 60 && /BOS \+13\.5 ·/.test(p6.held) && !/BOS \+13\.5 ·/.test(p6.gone) && !/BOS \+13\.5 ·/.test(p6.back) && /Over 97\.5 ·/.test(p6.tot[0]) && !/Over 97\.5 ·/.test(p6.tot[1]), p6]);
}

// ---------- F. I-2 (review M): the words to Claude pinned byte for byte — prdBrief for the four leagues, before the tip ("Tonight", made-up
//  sides and model numbers) and in play (no "Tonight"), and prdPicksLine; as (p) built them (e0c5681), word for word. A change to the block's
//  words needs this copy changed with it — and the owner's yes. (PRD_GOLDEN lives in tests/_prd_golden.js; tests/v17012_payload_unit.js reads it too.)
const { PRD_GOLDEN } = require('./_prd_golden');
{
  const TN = { nba: [110.4, 115.6], wnba: [80.2, 84.9], ncaaw: [61.3, 66.8], ncaam: [69.5, 75.1] }, bad = [];
  for (const sp of Object.keys(PRD_GOLDEN)) { const g = PRD_GOLDEN[sp]; if (S.prdBrief(sp, null) !== g.brief) bad.push(`${sp} brief`); if (S.prdBrief(sp, { A: 'AWY', H: 'HOM', a: TN[sp][0], h: TN[sp][1] }) !== g.tonight) bad.push(`${sp} tonight`); if (S.prdPicksLine(sp) !== g.picks) bad.push(`${sp} picks`); }
  T('F I-2. PERIOD SHARES (four leagues, with and without "Tonight") and PERIOD SPREADS (four leagues) byte for byte the golden strings', () => [bad.length === 0, bad]);
}
// ---------- F. I-1 and m-2 (review M): a deep men's college reading whose check answer holds Q1–Q4 rows and a quarter read — the picks request
//  holds no quarter and the reading keeps its own halves; the first step kept (r1Keep) holds no quarter either
// ---------- fix round 8 (the last review's F2): the period lines 1.70.12 added are no legs of a games list
{
  const pick = (m, pk, c) => ({ market: m, pick: pk, team: 'DET', counts: 'score', confidence: c, reason: 'r' });
  const recOf = (pred, gen, sport = 'nba') => ({ at: Date.now(), kind: 'pre', sport, label: 'BOS @ DET', names, pred, gen });
  const predA = { ...PRED(100, 116), winner: { team: 'DET', win_probability: 80 }, team_picks: [pick('Spread', 'DET -3.5', 77), pick('Moneyline', 'DET', 80)] };
  let gA = null, gC = null; try { gA = genOf(S, 'nba', predA); gC = genOf(S, 'nba', { ...predA, period_points: [{ period: 'H1', away: 48, home: 58 }, { period: 'H2', away: 52, home: 58 }] }); } catch { /* the checks below say so */ }
  S.cur.game = null; S.cur.sport = 'nba';
  const legsOf = rec => { let L = []; try { L = S.multiLegs(rec, 0, 60) || []; } catch { L = []; } return L; }, isPrd = l => !!l.t.gen && /^(1st|2nd|3rd|4th) (half|quarter)\b/i.test(l.t.market);
  T('F2a. the fixture is a real one: genLines gives the NBA game its period Winner rows, at 60 %+ (DET by 16), and gen.prd says the panel filled every period itself', () => { const w = (gA?.team || []).filter(t => / Winner$/.test(t.market)); return [w.length === 4 && w.every(t => t.pick === 'DET' && +t.confidence >= 60) && Object.values(gA.prd || {}).length === 4 && Object.values(gA.prd).every(z => z[2] === 'm'), { w: w.map(t => `${t.market} ${t.confidence}`), prd: gA && gA.prd }]; });
  T('F2b. a games list\'s legs of that game: Claude\'s two picks — no period line of the panel\'s own (before: its four period winners were legs)', () => { const L = legsOf(recOf(predA, gA)), m = L.map(l => `${l.ref} ${l.t.market}`); return [L.length >= 2 && L.some(l => l.ref === 'T1') && L.some(l => l.ref === 'T2') && !L.some(isPrd), m]; });
  T('F2c. six such games: every game\'s two Claude picks are among the list\'s 12 best (before: the period winners took the places — a later game\'s spread left out)', () => { const all = []; for (let g = 0; g < 6; g++) { let L = []; try { L = S.multiLegs(recOf(predA, gA), g, 60) || []; } catch { L = []; } all.push(...L); } all.sort((a, b) => b.c - a.c); const top = S.multiTop(all); return [top.length === 12 && [0, 1, 2, 3, 4, 5].every(g => top.filter(l => l.gi === g && !l.t.gen).length === 2), top.map(l => `${l.gi}:${l.t.market}`)]; });
  T('F2d. the rule itself: a period\'s Winner row never; a line of a period the panel filled in (the measured split) never; a line of a period the reading gave its own row for stays a leg as in 1.70.11', () => { const rC = recOf(predA, gC), row = m => (gC?.team || []).find(t => t.market === m), h1s = row('1st Half Spread'), h1w = row('1st Half Winner'), q1 = (gC?.team || []).find(t => /^1st Quarter /.test(t.market) && !/Winner/.test(t.market));
    return [!!h1s && !!h1w && !!q1 && gC.prd.H1[2] === 'c' && gC.prd.Q1[2] === 'm' && S.prdNoLeg(h1s, rC) === false && S.prdNoLeg(h1w, rC) === true && S.prdNoLeg(q1, rC) === true, { prd: gC && gC.prd, h1s: !!h1s, h1w: !!h1w, q1: q1 && q1.market }]; });
  T('F2e. left alone: a reading saved before 1.70.12 (no gen.prd), another sport\'s part line, a pick of Claude\'s named like a period, a prop', () => { const g = { gen: 1, market: '1st Half Spread', pick: 'DET -2.5', team: 'DET', counts: 'score', confidence: 70 };
    return [S.prdNoLeg(g, { sport: 'nba', gen: { team: [g] } }) === false && S.prdNoLeg(g, { sport: 'nfl', gen: { team: [g], prd: { H1: [1, 2, 'm'] } } }) === false && S.prdNoLeg({ ...g, gen: undefined, market: '1st Half Winner' }, { sport: 'nba', gen: { prd: { H1: [1, 2, 'm'] } } }) === false && S.prdNoLeg({ gen: 1, market: '1st Quarter Points', player: 'A B' }, { sport: 'nfl' }) === false, null]; });
}

const i1 = (async () => {
  const kindOf = b => { const t = JSON.stringify(b); return t.includes('THE PREDICTION (JSON)') ? 'review' : t.includes('# THE READING (fixed)') ? 'picks' : t.includes('# YOUR READING (to check)') ? 'check' : 'reading'; };
  const sink = [], READ = () => ({ summary: 's', winner: { team: 'HOM', win_probability: 64, projected_score: 'AWY 70 - HOM 76' }, projected_points: { away: 70, home: 76 }, team_picks: [], player_props: [], player_projections: [], key_factors: ['k'], risks: ['r'], poll_picks: [], team_stats: [],
    period_points: [{ period: 'H1', away: 46, home: 36 }, { period: 'H2', away: 35, home: 39 }, { period: 'Q1', away: 20, home: 17 }], market_reads: [{ ref: 'M1', market: 'Overtime', team: 'game', probability: 10, basis: 'b' }, { ref: 'M2', market: 'HOM to win the 2nd quarter', team: 'HOM', probability: 55, basis: 'b' }] });
  const claude = body => { const k = kindOf(body); sink.push({ k, body }); if (k === 'check') { const r = READ(); r.period_points = [{ period: 'Q1', away: 17, home: 19 }, { period: 'Q2', away: 18, home: 19 }, { period: 'Q3', away: 17, home: 19 }, { period: 'Q4', away: 18, home: 19 }]; r.market_reads = [{ ref: 'M1', market: 'HOM to win the 1st quarter', team: 'HOM', probability: 55, basis: 'b' }]; return r; } return k === 'picks' ? { team_picks: [], player_props: [] } : READ(); };
  const store = { settings: { apiKey: 'sk-ant-test', minConf: 60, saver: false, learn: true, dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
  const X = load(['askClaude'].filter(n => has(SRC, n)), store, { src: SRC, claude, fetch: async () => ({ status: 200, ok: true, headers: { get: () => null }, json: async () => ({}) }), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))) });
  let res = null, err = null; try { res = await X.askClaude('# GAME\nAWY @ HOM', 'LINES', 'LOGS', false, 'ncaam', () => {}, [], null, [], null, { deep: true, where: () => null, game: { id: 1, sport: 'ncaam', status: 'scheduled', awayTeamId: 11, homeTeamId: 22 }, names: { a: ['AWY'], h: ['HOM'] }, r1key: 'ncaam:1|pre' }); } catch (e) { err = String(e && e.message); }
  const pk = sink.find(x => x.k === 'picks'), t = pk ? JSON.stringify(pk.body) : '', i = t.indexOf('# THE READING (fixed)'), rd = i < 0 ? '' : t.slice(i, t.indexOf('\\n\\n', i + 25) > 0 ? t.indexOf('\\n\\n', i + 25) : undefined);
  T('F I-1. a deep men\'s college reading, its check answer full of quarters: the picks request\'s reading holds no quarter row and no quarter read (the gate just before the picks request is built)', () => [sink.map(x => x.k).join(',') === 'reading,check,picks' && rd.length > 50 && !/period\\":\\"Q[1-4]/.test(rd) && !/quarter/i.test(rd), err || rd.slice(0, 400)]);
  T('F I-1. …and the reading keeps its own halves (a check answer whose rows were all gated away doesn\'t wipe them): H1 and H2 sent and saved', () => [/period\\":\\"H1/.test(rd) && /period\\":\\"H2/.test(rd) && !!res && JSON.stringify((res.pred.period_points || []).map(x => x.period)) === '["H1","H2"]', res && res.pred.period_points]);
  const ks = Object.keys(store).filter(x => /^r1:/.test(x));
  T('F m-2. the first step kept for a men\'s college reading (r1:…|pre) is the gated one: no quarter row or read in storage', () => [ks.length === 1 && !/Q[1-4]\\\\"|quarter/i.test(JSON.stringify(store[ks[0]])), ks.map(k => JSON.stringify(store[k]).slice(0, 300))]);
})();

i1.then(() => done(), e => { check('F I-1 ran', false, String(e && e.stack)); done(); });
