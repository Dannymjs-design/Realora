// 1.70.12 — the merge: the parts checked together. Three parts were built apart on 1.70.10 — (s) the Settled headline and the edge stability
// badge, (p) basketball's period picks, (l) live stats near-immediately — and joined on 1.70.11. What each part's own tests can't see:
//   m1  one badge for one line — the owner's ★ line the very line the tile's own badge is on (the same number, side and line) and the tile's
//       badge showing: the tile says it once, the ★ row's own badge left out; a ★ on another line (or the other side), or the tile's badge
//       empty, keeps its own (sldSameLine, sldStarBadge; the ★ rows drawn after the tile's line is set this draw)
//   m2  the ★ row's badge at the ★ row's own size (1.70.11's 12 px — the phone's .wrap.ph .ldr .lw 12.5 px had won on it), inside .nolog
//   m3  1.70.11 intact under the parts: the step labels, the ★ rows at 12 px; the ★ rows (s) and (p) added at 12 px or more and kept out of
//       the watch log (.nolog / .mbc)
//   m4  (s) reads no part and moves no price: a reading whose only total is a 1st half's gives the tile's badge no line; every price the same
//       with the Settled figure held off the raw number
//   m5  (p) moves a basketball part's price (its measured spread) and nothing of the whole game: the whole game's prices on a grid of states
//       are 1.70.10's (dce1821) to the last digit, and a hockey, a football and a soccer part's too
//   m6  the version
// Each non-guard check fails on the build before the merge's fix (RP_FILE=<that copy>); m3–m5 are guards. The games are made up.
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { r = [false, `threw: ${String(e && e.message).slice(0, 200)}`]; } check(what, !!r[0], r[1]); };
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const count = (t, s) => String(t).split(s).length - 1;

// ---- the fixture of tests/v17012s_unit.js (an NBA game in the 3rd, a pre-game reading with Under 226.5 and OKC −2.5)
const NM = { a: ['SAC', 'Kings', 'Sacramento Kings'], h: ['OKC', 'Thunder', 'Oklahoma City Thunder'] };
const game = (x = {}) => ({ id: 5, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, homeTeamId: 18, awayTeamId: 30, period: 3, periodName: '3', timeRemainingMinutes: 6, timeRemainingSeconds: 12, awayTeamScore: 70, homeTeamScore: 72,
  awayTeam: { id: 30, sport: 'nba', key: 'SAC', name: 'Kings' }, homeTeam: { id: 18, sport: 'nba', key: 'OKC', name: 'Thunder' }, ...x });
const rec = (at = Date.now() - 3 * 3600e3) => ({ at, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAC @ OKC', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'OKC', win_probability: 60 }, projected_points: { away: 110, home: 112 }, team_picks: [{ market: 'Total Points', pick: 'Under 226.5', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a' }, { market: 'Spread', pick: 'OKC -2.5', team: 'OKC', counts: 'score', confidence: 66, reason: 'r', against: 'a' }], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] } });
const onScreen = (S, r, g) => Object.assign(S.cur, { sport: g.sport, key: `${g.sport}:${g.id}`, gameId: g.id, watch: { sport: g.sport, id: g.id }, game: g, data: r, preds: { pre: r, live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });
const NAMES = ['cur', 'settings', 'view', 'ladTot', 'ladSpread', 'ladSt', 'mbToggle', 'betOf', 'namesOf', 'trackPick', 'liveBase', 'sldMem', 'sldOf', 'sldStarBadge', 'sldLineSet', 'sldAtDraw', 'CSS', 'WL_OUT'];
const B = (S, k) => S.sldOf ? S.sldOf(`nba:5|${k}`) : null;

// ── m1. one badge for one line ──
{
  const S = load(NAMES, { settings: { minConf: 60, totalsHigh: true } }), r = rec(); onScreen(S, r, game());
  try { S.mbToggle(r.at, 'T1'); S.mbToggle(r.at, 'T2'); } catch { /* none */ }
  // the tile's reads against its own lines (each read's d kept): the total 3.4 under 226.5, OKC covering −2.5 by 3.5
  const mT = B(S, 'T'), mM = B(S, 'M');
  if (mT) { mT.bl = { id: `r${r.at}|226.5`, L: 226.5, sd: 'under' }; mT.reads = [{ v: 223.0, d: -3.5 }, { v: 223.4, d: -3.1 }, { v: 222.9, d: -3.6 }]; }
  if (mM) { mM.bl = { id: `r${r.at}|h|-2.5`, X: 'h', v: -2.5 }; mM.reads = [{ v: -6, d: 3.5 }, { v: -6.2, d: 3.7 }, { v: -5.8, d: 3.3 }]; }
  const tot = (() => { try { return S.ladTot(r).html; } catch (e) { return `ERR ${e.message}`; } })(), spr = (() => { try { return S.ladSpread(r).html; } catch (e) { return `ERR ${e.message}`; } })();
  const mine = h => (h.match(/<div class="lmine nolog">[^]*?(?=<div class="lmine|<div class="l(?:r|w|fx)|$)/g) || []).join(' ');
  T('m1. the ★ on Under 226.5, the very line the Total tile\'s badge is on: "HOLDING UNDER 226.5" said once — the tile\'s, under its head; the ★ row has none of its own', () => [count(txt(tot), 'HOLDING UNDER 226.5') === 1 && /lhd[^]*?data-sldb="nba:5\|T"[^>]*>HOLDING UNDER 226\.5/.test(tot) && /★ you took/.test(txt(tot)) && !/sldb/.test(mine(tot)), { said: count(txt(tot), 'HOLDING UNDER 226.5'), mine: txt(mine(tot)) }]);
  T('m1. the ★ on OKC −2.5, the Spread tile\'s own line: its badge said once, the tile\'s', () => [count(txt(spr), 'HOLDING OKC −2.5') === 1 && /data-sldb="nba:5\|M"[^>]*>HOLDING OKC −2\.5/.test(spr) && /★ you took/.test(txt(spr)) && !/sldb/.test(mine(spr)), { said: count(txt(spr), 'HOLDING OKC −2.5'), mine: txt(mine(spr)) }]);
  const w = s => `${s > 0 ? 'OVER' : 'UNDER'} X`;
  T('m1. a ★ on another line keeps its own badge (Under 228.5 beside the tile\'s 226.5); a ★ on the same line keeps none whatever side it took (Under or Over 226.5 — the lead\'s ruling: the words say where the number sits against the line)', () => { const a = S.sldStarBadge('T', { L: 228.5 }, w), b = S.sldStarBadge('T', { L: 226.5 }, w), c = S.sldStarBadge('T', { L: 226.5, sd: 'over' }, w); return [/HOLDING UNDER X · 3 reads/.test(a) && b === '' && c === '', [txt(a), b, c]]; });
  T('m1. the spread: the tile\'s own line from either side (OKC −2.5, SAC +2.5) none; another line or the other side\'s other line (OKC −3.5, SAC −2.5) keeps its own', () => { const w2 = s => (s > 0 ? 'Y' : 'N'), a = S.sldStarBadge('M', { X: 'h', v: -2.5 }, w2), b = S.sldStarBadge('M', { X: 'a', v: 2.5 }, w2), c = S.sldStarBadge('M', { X: 'h', v: -3.5 }, w2), d = S.sldStarBadge('M', { X: 'a', v: -2.5 }, w2); return [a === '' && b === '' && /HOLDING/.test(c) && /HOLDING/.test(d), [a, b, txt(c), txt(d)]]; });
  // the tile's badge empty (its reads from before its line — d unknown): the ★ row keeps its own (tests/v17012s_unit.js 5e's case)
  const S2 = load(NAMES, { settings: { minConf: 60, totalsHigh: true } }), r2 = rec(); onScreen(S2, r2, game()); try { S2.mbToggle(r2.at, 'T1'); } catch { /* none */ }
  const m2 = B(S2, 'T'); if (m2) m2.reads = [{ v: 223.0 }, { v: 223.4 }, { v: 222.9 }];
  const t2 = (() => { try { return S2.ladTot(r2).html; } catch (e) { return `ERR ${e.message}`; } })();
  T('m1. (guard) the tile\'s badge empty: the ★ row on its line keeps its own ("HOLDING UNDER 226.5 · 3 reads (−3.4 avg)" inside .lmine.nolog)', () => [/class="lmine nolog"[^]*HOLDING UNDER 226\.5 · 3 reads \(−3\.4 avg\)/.test(t2) && !/data-sldb="nba:5\|T"[^>]*>HOLDING/.test(t2), txt(mine(t2))]);
}

// ── m1b. the rule holds at once: the tile's badge changing state at a 30-s read between draws asks for a draw while a ★ stands on its line ──
{
  const S = load([...NAMES, 'sldTick', '~sldDrawAsked'], { settings: { minConf: 60, totalsHigh: true } }), r = rec(); onScreen(S, r, game());
  try { S.mbToggle(r.at, 'T1'); } catch { /* none */ }
  const run = (star) => {
    const m = B(S, 'T'); if (!m || typeof S.sldTick !== 'function') return null;
    m.bl = { id: `r${r.at}|226.5`, L: 226.5 }; m.reads = [{ v: 223.0, d: -3.5 }, { v: 223.4, d: -3.1 }]; m.rt = 0; m.tk = 0; m.bon = false; m.bsh = true /* (fix round 1: it has shown before in this game — its first showing is a draw's, U-S2) */; m.sdup = !!star; m.bw = s => `${s > 0 ? 'OVER' : 'UNDER'} 226.5`; // (two reads: nothing yet — the third, at this tick, turns it on)
    const sb = { textContent: '', classList: { toggle() {} } }, el = { querySelector: () => null, closest: () => ({ querySelector: q => (/sldb/.test(q) ? sb : null) }) }, kid = { d: { sld: 'nba:5|T', sg: '1', w: '' } };
    const a0 = S.sldDrawAsked; S.sldTick(el, kid, 222.9, Date.now() + 3600e3, 2000); return { on: sb.textContent, asked: S.sldDrawAsked - a0 };
  };
  const yes = run(true), no = run(false);
  T('m1b. the tile\'s badge coming on at a read between draws with a ★ row on its line: one draw asked at once (so the ★ row\'s own badge goes); with no ★ on its line, none', () => [!!yes && /HOLDING UNDER 226\.5/.test(yes.on) && yes.asked === 1 && !!no && no.asked === 0, [yes, no]]);
}

// ── m2 / m3. sizes and .nolog ──
{
  const S = load(['CSS', 'WL_OUT', 'collect']), C = String(S.CSS || '');
  const rules = C.split('}').map(x => x.trim()).filter(Boolean).map(x => { const i = x.indexOf('{'); return { sel: x.slice(0, i).replace(/\/\*[^]*?\*\//g, '').trim(), body: x.slice(i + 1) }; });
  const fs1 = sel => { const r = rules.find(x => x.sel.split(',').map(s => s.trim()).includes(sel)); const m = r && /font-size:\s*([\d.]+)px|font-size:\s*(inherit)/.exec(r.body); return m ? (m[1] ? +m[1] : m[2]) : null; };
  T('m2. the ★ row\'s badge takes the ★ row\'s own size (.ldr .lmine .lw.sldb — inherit, over the phone\'s .wrap.ph .ldr .lw 12.5 px); the ★ row 12 px', () => [fs1('.ldr .lmine .lw.sldb') === 'inherit' && fs1('.ldr .lmine') === 12, [fs1('.ldr .lmine .lw.sldb'), fs1('.ldr .lmine'), fs1('.wrap.ph .ldr .lw')]]);
  T('m3. (guard) 1.70.11\'s ★ rows at 12 px (.mbsp, .ldr .lmine, .mbh, .mbr>.small); the badge 12 px, the Settled figure\'s "raw" 12 / 12.5, the Periods rows 12, the ☆ / ★ chip 12', () => { const v = ['.mbsp', '.ldr .lmine', '.mbh', '.mbr>.small', '.sldb', '.ldr .lhd .lon .sldr', '.wrap.ph .ldr .lhd .lon .sldr', '.prd .prr', '.mbc'].map(s => [s, fs1(s)]); return [v.every(([, x]) => typeof x === 'number' && x >= 12), v]; });
  T('m3. (guard) the ★ elements the parts added stay out of the watch log: WL_OUT drops .nolog and .mbc (the ★ row\'s badge sits in .lmine.nolog, the drop row\'s in .why.nolog, a period row\'s cards carry the ☆ / ★ as .mbc)', () => [/\.nolog/.test(S.WL_OUT || '') && /\.mbc/.test(S.WL_OUT || ''), S.WL_OUT]);
  T('m3. (guard) 1.70.11\'s step labels: "Reading lines, polls, posts and players" and "Reading team rankings and splits"; no "Reading odds" anywhere', () => [SRC.includes('Reading lines, polls, posts and players') && SRC.includes("onStep('Reading team rankings and splits')") && !/Reading odds/.test(SRC), null]);
}

// ── m4. (s) reads no part, moves no price ──
{
  const S = load(NAMES, { settings: { minConf: 60, totalsHigh: true } }), r = rec();
  r.pred.team_picks = [{ market: '1st Half Total Points', pick: 'Under 112.5', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a' }];
  onScreen(S, r, game());
  try { S.ladTot(r); } catch { /* none */ }
  const m = B(S, 'T');
  T('m4. (guard) a reading whose only total is the 1st half\'s: the Total tile\'s badge never takes it — its line is the bar\'s or none, never 112.5', () => [!!m && !(m.bl && +m.bl.L === 112.5), m && m.bl]);
  const rr = rec(); rr.pred.team_picks.push({ market: '1st Half Total Points', pick: 'Under 112.5', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a' }, { market: '1st Quarter Spread', pick: 'OKC -1.5', team: 'OKC', counts: 'score', confidence: 62, reason: 'r', against: 'a' });
  const S2 = load(NAMES, { settings: { minConf: 60, totalsHigh: true } }); onScreen(S2, rr, game({ period: 1, periodName: '1st', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 9, homeTeamScore: 6 }));
  const px = () => rr.pred.team_picks.map(t => { try { const st = S2.trackPick(t, false, rr, S2.cur.game, []); return st ? [st.p, st.nums && st.nums.more] : null; } catch (e) { return `ERR ${e.message}`; } });
  const p0 = px(); try { S2.ladTot(rr); S2.ladSpread(rr); } catch { /* none */ }
  const mm = B(S2, 'T'); if (mm) { mm.s = 999; mm.at = Date.now(); } // (the Settled figure held far off the raw number)
  try { S2.ladTot(rr); } catch { /* none */ }
  const p1 = px();
  T('m4. (guard) every price — the whole game\'s and the parts\' — the same with the Settled figure held off the raw number', () => [JSON.stringify(p0) === JSON.stringify(p1) && p0.every(x => Array.isArray(x) && Number.isFinite(x[0])), [p0, p1]]);
}

// ── m5. (p)'s measured part spread moves a basketball part, nothing of the whole game, no other sport ──
{
  const BASE = gitShow('dce1821');
  if (!BASE) noHistory(check, 'dce1821', 'the prices against 1.70.10');
  else {
    const mk = src => load0(['cur', 'settings', 'trackPick'], { settings: { minConf: 60, totalsHigh: true } }, { src });
    const X = mk(require('./_fbc').noFb(require('./_soc').noSoc(require('./_xs').noOtRamp(require('./_xs').noMarK(SRC)))) /* (football's own clock too — tests/_fbc.js) (the review's fix round, B-3 and B-7: the overtime's way in and the range near level off too — tests/v1790m2_unit.js 7d, 7h) */), Y = mk(BASE); // (1.79.0 XS: the whole game's margin at its measured spread in play off — its own checks are tests/v1790xs_unit.js)
    const NMx = sp => ({ a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] });
    const G = (sp, x) => ({ id: 7, sport: sp, season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, homeTeamId: 2, awayTeamId: 1, awayTeam: { id: 1, sport: sp, key: 'AWY', name: 'Aways' }, homeTeam: { id: 2, sport: sp, key: 'HOM', name: 'Homes' }, ...x });
    const R = (sp, pts, picks) => ({ at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: sp, label: 'AWY @ HOM', names: NMx(sp), frac: 1, fracRaw: 1, bar: 60, live: null,
      pred: { summary: 's', winner: { team: 'HOM', win_probability: 60 }, projected_points: { away: pts[0], home: pts[1] }, team_picks: picks, player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] } });
    const on = (S, r, g) => Object.assign(S.cur, { sport: g.sport, key: `${g.sport}:${g.id}`, gameId: g.id, watch: { sport: g.sport, id: g.id }, game: g, data: r, preds: { pre: r, live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });
    const pk = (market, pick, team = 'game') => ({ market, pick, team, counts: 'score', confidence: 65, reason: 'r', against: 'a' });
    const full = (S, r, g, t) => { on(S, r, g); try { return S.trackPick(t, false, r, g, []); } catch (e) { return `E${e.message}`; } };
    const price = (S, r, g, t) => { const st = full(S, r, g, t); return st && Number.isFinite(st.p) ? st.p : null; };
    const WHOLE = { nba: [pk('Total Points', 'Over 224.5'), pk('Spread', 'HOM -3.5', 'HOM'), pk('Moneyline', 'HOM', 'HOM'), pk('Total Points', 'Under 231.5')] };
    const states = [];
    for (const [per, pn, mn, a, h] of [[1, '1st', 9, 10, 12], [2, '2nd', 3, 50, 55], [3, '3rd', 6, 80, 78], [4, '4th', 4, 101, 104], [4, '4th', 1, 106, 108]]) states.push(G('nba', { period: per, periodName: pn, timeRemainingMinutes: mn, timeRemainingSeconds: 12, awayTeamScore: a, homeTeamScore: h }));
    const r0 = R('nba', [110, 114], []);
    let diff = 0, n = 0; const ex = [];
    let fin = 0; for (const g of states) for (const t of WHOLE.nba) { const a = JSON.stringify(full(X, r0, g, t)), b = JSON.stringify(full(Y, r0, g, t)); n++; if (Number.isFinite(price(X, r0, g, t))) fin++; if (a !== b) { diff++; if (ex.length < 3) ex.push([g.period, t.pick, a.slice(0, 200), b.slice(0, 200)]); } }
    T(`m5. (guard) the NBA's whole game on ${states.length} states × ${WHOLE.nba.length} lines: 1.70.10's prices to the last digit`, () => [n > 0 && fin === n && diff === 0, { n, priced: fin, diff, ex }]);
    const g1 = states[0], h1 = pk('1st Half Total Points', 'Over 110.5'), q2 = pk('2nd Quarter Spread', 'HOM -1.5', 'HOM');
    const pa = price(X, r0, g1, h1), pb = price(Y, r0, g1, h1), qa = price(X, r0, g1, q2), qb = price(Y, r0, g1, q2);
    T('m5. (p) a basketball half\'s and quarter\'s price move with the measured spread (1st Half Over 110.5, 2nd Quarter HOM −1.5 in the 1st) — not 1.70.10\'s', () => [Number.isFinite(pa) && Number.isFinite(qa) && pa !== pb && qa !== qb, [pa, pb, qa, qb]]);
    const other = [['nhl', [2.8, 3.2], { period: 1, periodName: '1st', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 1 }, pk('1st Period Total Goals', 'Over 1.5')],
      ['nfl', [20, 27], { period: 1, periodName: '1st', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 7, homeTeamScore: 3 }, pk('1st Half Total Points', 'Over 21.5')],
      ['soccer', [1.2, 1.5], { period: 1, periodName: '1st Half', clock: { minutes: 20 }, timeRemainingMinutes: 25, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 }, pk('1st Half Total Goals', 'Over 0.5')]];
    const oo = other.map(([sp, pts, gx, t]) => { const r = R(sp, pts, []), g = G(sp, gx); return [sp, price(X, r, g, t), price(Y, r, g, t)]; });
    T('m5. (guard) a hockey, a football and a soccer part\'s price: 1.70.10\'s to the last digit', () => [oo.every(([, a, b]) => Number.isFinite(a) && a === b), oo]);
  }
}

// ── m7. (l) × (s): boxes every 1–4 s and a redraw a second — the Settled headline as with a 12-s box ──
// The same raw number (a box landing every 1–4 s at a sub-second moment, the ticker sliding it between), three ways: the ticker alone; a draw
// every 12 s (1.70.10's box); a draw at each box landing and once a second besides ((l)'s). The rule is the 1-s ticker's: a draw never decides
// the hold differently — the Settled number at every whole second the same in all three, and the ticker writes the big figure only when its
// text changes.
{
  const RD = Date.now, clk = { t: 1.9e12 }; Date.now = () => clk.t;
  try {
    const world = draws => {
      const S = load(['cur', 'settings', 'view', 'sldAtDraw', 'sldTick', 'sldOf', 'sldMem', '~lastHiddenAt'], { settings: { minConf: 60 } }), r = rec(); onScreen(S, r, game());
      if (typeof S.sldAtDraw !== 'function' || typeof S.sldTick !== 'function') return null;
      let rnd = 17; const R = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
      const T0 = clk.t, out = []; let tB = 0, vB = 221, next = 0.37, lastDraw = -99, writes = 0, txtChg = 0, prev = null, kid = null, sv = null;
      const mkEl = txt => { sv = { dataset: {}, _t: txt, set textContent(v) { writes++; this._t = v; }, get textContent() { return this._t; } }; kid = { d: { sld: 'nba:5|T', sg: '1', w: '' } }; return { querySelector: q => (q === '.sldv' ? sv : null), closest: () => null }; };
      let el = mkEl('');
      for (let ms = 0; ms <= 900000; ms += 50) {
        const t = ms / 1000; clk.t = T0 + ms;
        if (t >= next) { tB = t; vB = 221 + 0.004 * t + 3 * Math.sin(t / 37) + (R() < 0.3 ? (R() - 0.5) * 3.2 : 0); next = t + 1 + 3 * R(); if (draws === 'each') { el = mkEl(S.sldAtDraw('T', vB, r.at, 2000).toFixed(1)); lastDraw = t; } }
        const v = vB - 0.03 * (t - tB);
        if ((draws === 'each' && t - lastDraw >= 1) || (draws === '12' && t - lastDraw >= 12)) { el = mkEl(S.sldAtDraw('T', v, r.at, 2000).toFixed(1)); lastDraw = t; }
        if (ms % 250 === 0) S.sldTick(el, kid, v, clk.t, 2000);
        if (ms % 1000 === 0) { const s = S.sldOf('nba:5|T').s; out.push(s); const tx = sv._t; if (prev != null && tx !== prev) txtChg++; prev = tx; }
      }
      return { out, writes, txtChg };
    };
    const A = world('none'), B = world('12'), C = world('each');
    const diff = (x, y) => x.out.filter((v, i) => Math.abs(v - y.out[i]) > 1e-9).length, chg = x => x.out.filter((v, i) => i && v !== x.out[i - 1]).length;
    T('m7. the same raw number: the Settled headline at every whole second the same with a draw every 12 s and with a draw at each 1–4 s box and once a second — as the ticker alone decides it', () => [!!A && !!B && !!C && diff(A, B) === 0 && diff(A, C) === 0 && chg(A) > 5, A && B && C && { ticks: A.out.length, differ12: diff(A, B), differEach: diff(A, C), changes: [chg(A), chg(B), chg(C)] }]);
    T('m7. …and the ticker writes the big figure only when its text changes (a draw a second: never more writes than changes of the text)', () => [!!C && C.writes <= C.txtChg + 1, C && { writes: C.writes, changes: C.txtChg }]);
  } finally { Date.now = RD; }
}

// ── m8. (l)'s redraw signature knows what (s) and (p) draw from a box ──
// boxDraw redraws a box landing only when boxSigOf(box) moved: a box that changes nothing shown keeps it; one that changes a number a card,
// the Periods box, the tiles' rows or the badge's inputs show moves it.
{
  const S = load(['boxSigOf']), sig = S.boxSigOf;
  const row = (id, tid, pts, x = {}) => ({ id, teamId: tid, minutes: 20, seconds: 0, onCourtAt: 1000, player: { firstName: 'A', lastName: `B${id}` }, statValues: [{ label: 'pts', value: String(pts) }, { label: 'reb', value: '3' }], ...x });
  const BOX = () => ({ playerBoxScores: [row(1, 11, 10), row(2, 12, 8)], gameBoxScore: { periods: [{ sequence: 1, label: '1st', awayTeamScore: 25, homeTeamScore: 22 }, { sequence: 2, label: '2nd', awayTeamScore: null, homeTeamScore: null }],
    teamBoxScores: [{ teamId: 11, statValues: [{ label: 'cor', value: '4' }], lineup: [{ playerId: 10, slot: 1 }], bench: [{ playerId: 30 }], subMinutes: {} }, { teamId: 12, statValues: [{ label: 'cor', value: '2' }], lineup: [{ playerId: 20, slot: 1 }], bench: [], subMinutes: {} }] },
    stats: { injuries: [], runs: [] } });
  const b0 = BOX(), same = JSON.parse(JSON.stringify(b0)), ch = f => { const b = BOX(); f(b); return sig(b) !== sig(b0); };
  T('m8. (guard) the same box landing again: the same signature — no redraw', () => [typeof sig === 'function' && sig(same) === sig(b0), null]);
  T('m8. (guard) a player\'s count (a card), a team count (the tiles\' rows — corners), a period row (the Periods box, a part\'s lines): each a new signature — a redraw', () => [typeof sig === 'function' && ch(b => { b.playerBoxScores[0].statValues[0].value = '12'; }) && ch(b => { b.gameBoxScore.teamBoxScores[0].statValues[0].value = '5'; }) && ch(b => { b.gameBoxScore.periods[1].awayTeamScore = 3; }), null]);
  T('m8. soccer\'s substitution in the team box (subMinutes, the lineup, the bench — the added time, so the tiles\' numbers, the Settled figure and the badge\'s reads; the squad on the cards) and a player\'s start or out-reason: a new signature', () => [typeof sig === 'function' && ch(b => { b.gameBoxScore.teamBoxScores[0].subMinutes = { 10: 61 }; }) && ch(b => { b.gameBoxScore.teamBoxScores[1].lineup = [{ playerId: 21, slot: 1 }]; }) && ch(b => { b.gameBoxScore.teamBoxScores[0].bench = []; }) && ch(b => { b.playerBoxScores[1].started = true; }) && ch(b => { b.playerBoxScores[1].didNotPlayDisplay = 'Inactive'; }), null]);
}

// ── F. fix round 1 (the lead's FIXES1.md) ──
{
  const S = load([...NAMES, 'sldTick', '~sldDrawAsked', 'sldTileBadge', 'sldBadgeTxt', 'sldBadgeOf', 'sldDropBadge', 'sldTitle', 'sldRawTxt', 'mdlLineHtml', 'sldHere', 'CSS'], { settings: { minConf: 60, totalsHigh: true } }), r = rec(); onScreen(S, r, game());
  const fn = n => typeof S[n] === 'function';
  // U-S2: the tile's badge line kept once shown; its first showing at a draw
  const m = B(S, 'T');
  const tick = (bsh, reads) => { if (!m || !fn('sldTick')) return null; m.bl = { id: `r${r.at}|226.5`, L: 226.5 }; m.reads = reads; m.rt = 0; m.tk = 0; m.bon = false; m.bsh = bsh; m.sdup = false; m.bw = s => `${s > 0 ? 'OVER' : 'UNDER'} 226.5`;
    const sb = { textContent: '', classList: { toggle() {} } }, el = { querySelector: () => null, closest: () => ({ querySelector: q => (/sldb/.test(q) ? sb : null) }) }, kid = { d: { sld: 'nba:5|T', sg: '1', w: '' } };
    const a0 = S.sldDrawAsked; S.sldTick(el, kid, 222.9, Date.now() + 7200e3, 2000); return { txt: sb.textContent, asked: S.sldDrawAsked - a0 }; };
  const first = tick(false, [{ v: 223.0, d: -3.5 }, { v: 223.4, d: -3.1 }]), later = tick(true, [{ v: 223.0, d: -3.5 }, { v: 223.4, d: -3.1 }]);
  T('F U-S2. the tile\'s badge\'s first showing in a game is a draw\'s: the 1-s tick writes nothing and asks one draw; once it has shown, the tick writes it', () => [!!first && first.txt === '' && first.asked === 1 && !!later && /^HOLDING UNDER 226\.5/.test(later.txt) && later.asked === 0, [first, later]]);
  const drawn = (bsh, reads) => { if (!m || !fn('sldTileBadge')) return ''; m.bl = { id: `r${r.at}|226.5`, L: 226.5 }; m.reads = reads; m.bon = false; m.bsh = bsh; return S.sldTileBadge('T', s => `${s > 0 ? 'OVER' : 'UNDER'} 226.5`); };
  const e0 = drawn(false, []), e1 = drawn(true, []), C = String(S.CSS || '');
  T('F U-S2. once shown in this game the tile\'s badge keeps its line when it has nothing to say (.sldk: an empty line of the badge\'s height), never shown before: none (display:none)', () => [/class="lw sldb sldk"/.test(e1) && !/sldk/.test(e0) && /\.sldb\.sldk:empty\{display:block\}/.test(C) && /\.sldb\.sldk:empty::before\{content:"\u00a0"\}/.test(C), [e0, e1]]);
  const ms = B(S, 'T'); if (ms) { ms.bl = { id: `r${r.at}|226.5`, L: 226.5 }; ms.bon = false; ms.ssh = { 'T|228.5': 'HOLDING UNDER 228.5 · 3 reads (−3.0 avg)' }; ms.reads = [{ v: 229 }, { v: 229.1 }, { v: 229.2 }]; }
  const sh = (() => { try { return S.sldStarBadge('T', { L: 228.5 }, s => `${s > 0 ? 'OVER' : 'UNDER'} 228.5`); } catch (e) { return `ERR ${e.message}`; } })();
  T('F U-S2. a ★ row\'s badge once shown keeps its place with nothing to say: its last words hidden (.sldh, visibility:hidden, aria-hidden), inside its .nolog row', () => [/class="lw sldb sldh" aria-hidden="true">HOLDING UNDER 228\.5/.test(sh) && /\.sldh\{visibility:hidden\}/.test(C), sh]);
  T('F U-S3. on the phone the badge keeps one line with a 6-letter key and a two-digit spread ("HOLDING MIZZOU −12.5 · 6 reads (clears it by 10.4 avg)" — measured at 390 px: two lines with the badge\'s letter-spacing, one without): .wrap.ph .ldr .lw.sldb{letter-spacing:0}', () => [/\.wrap\.ph \.ldr \.lw\.sldb\{letter-spacing:0\}/.test(C), null]);
  // U-S3: raw beside the Settled margin
  T('F U-S3. "raw 30.9" on the Settled figure\'s side; in full on the other side or level ("raw LKP by 0.3", "raw level")', () => { if (!fn('sldRawTxt')) return [false, 'no sldRawTxt']; const a = S.sldRawTxt(30.9, 'RIV', 'LKP', 31.5), b = S.sldRawTxt(-0.3, 'RIV', 'LKP', 1.2), c = S.sldRawTxt(0.02, 'RIV', 'LKP', 1.2); return [a === '30.9' && b === 'LKP by 0.3' && c === 'level', [a, b, c]]; });
  const sm = B(S, 'M'); if (sm) { sm.s = NaN; }
  const sp = (() => { try { return S.ladSpread(r).html; } catch (e) { return `ERR ${e.message}`; } })();
  T('F U-S3. the Spread head as drawn: "on track for OKC by N raw N" — the raw number alone on the big figure\'s side (data-v carries the side for the ticker)', () => [/<b class="sldv"[^>]* data-v="-?[\d.]+"[^>]*>OKC by \d+\.\d<\/b> <span class="sldr">raw <b class="lp">\d+\.\d<\/b>/.test(sp), txt(sp).slice(0, 160)]);
  T('F U-S3. (source) the ticker writes the raw margin the same short way every frame (sldRawTxt with the Settled side sldTick keeps — kid.ssv)', () => [/d\.sld \? sldRawTxt\(pv, d\.w, '', kid\.ssv/.test(SRC) && /if \(k === 'M'\) kid\.ssv = sg \* s;/.test(SRC), null]);
  // U-P3, U-notes
  const bOf = ds => S.sldBadgeOf(ds.map(d => ({ d })), 2.5);
  T('F U-P3. a spread\'s badge: "HOLDING RIV −2.5 · 3 reads (clears it by 1.8 avg)"; the total\'s keeps the owner\'s "(−3.2 avg)"', () => { const a = S.sldBadgeTxt(bOf([1.5, 2.1, 1.8]), 2.5, () => 'RIV −2.5', true, true), b = S.sldBadgeTxt(S.sldBadgeOf([-3, -3.4, -3.2].map(d => ({ d })), 2), 2, () => 'UNDER 224.5'); return [a === 'HOLDING RIV −2.5 · 3 reads (clears it by 1.8 avg)' && b === 'HOLDING UNDER 224.5 · 3 reads (−3.2 avg)', [a, b]]; });
  const md = B(S, 'T'); if (md) md.reads = [{ v: 220, rd: -3 }, { v: 220.5, rd: -2.6 }, { v: 219.8, rd: -3.9 }];
  const dr = (() => { try { return S.sldDropBadge({ market: 'Total Points', pick: 'Under 230.5', team: 'game', counts: 'score' }, 'q1'); } catch (e) { return `ERR ${e.message}`; } })();
  T('F U-note. the drop row\'s badge says against what: "vs Real\'s line: HOLDING UNDER · 3 reads (−3.2 avg)" (no number of Real\'s)', () => [/>vs Real's line: HOLDING UNDER · 3 reads \(−3\.2 avg\)</.test(dr.replace(/&#39;/g, "'")), dr]);
  T('F U-note. the big figure\'s title says the path chart and the high / low are the raw number\'s', () => [/path chart and the high \/ low beside it are the raw number's/.test(fn('sldTitle') ? S.sldTitle('nba') : ''), fn('sldTitle') ? S.sldTitle('nba').slice(-160) : '']);
  // M n-5: the model line's "raw" only with the layer on
  const ml = on => { try { if (!on) S.cur.watch = { sport: 'nba', id: 999 }; else S.cur.watch = { sport: 'nba', id: 5 }; return txt(S.mdlLineHtml({ ticks: false, secs: 1500 }, { have: 73, more: 70, kind: 'count' }, 148)); } catch { return ''; } };
  const lOn = ml(true), lOff = ml(false); S.cur.watch = { sport: 'nba', id: 5 };
  T('F M n-5. the model line says "raw" only beside a raw figure (the layer on); off (a game lent, no layer) its words are 1.70.10\'s ("… over on track")', () => [/over raw$/.test(lOn) && /over on track$/.test(lOff), [lOn, lOff]]);
}

// ── F3. the clock inside a tracker line (fix round 3, the lead's item 2): every grade's colour at 4.5:1 or more on a card and a fold's card,
//    worked out from the CSS constant's own values — the line's dim a colour, not an opacity (with .82 the grade scale's red was 4.36 / 4.11)
{
  const CSSv = load0(['CSS'], {}, FILE ? { file: FILE } : {}).CSS || '';
  const rules = CSSv.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map(r => r.split('{')).filter(x => x.length === 2).map(([sl, b]) => [sl.trim(), b.trim()]);
  const ruleOf = sel => (rules.find(([sl]) => sl.split(',').map(x => x.trim()).includes(sel)) || [, ''])[1];
  const vr = n => (CSSv.match(new RegExp(`--${n}:\\s*(#[0-9a-fA-F]{6})`)) || [])[1];
  const hex = h => [0, 2, 4].map(i => parseInt(h.replace('#', '').slice(i, i + 2), 16));
  const Lum = c => { const a = c.map(x => x / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
  const ratio = (fg, bg, op) => { const F = hex(fg), B = hex(bg), M = F.map((x, i) => Math.round(x * op + B[i] * (1 - op))); const x = Lum(M), y = Lum(B); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const tl = ruleOf('.trk .tl'), op = +((/opacity:\s*([\d.]+)/.exec(tl) || [, 1])[1]);
  const out = [];
  for (const g of ['ga', 'gb', 'gc', 'gd', 'gf']) for (const bg of ['card', 'card2']) { const r = ratio(vr(g), vr(bg), op); if (!(r >= 4.5)) out.push(`${g} on ${bg} ${r.toFixed(2)}`); }
  T('F3. a tracker line\'s clock in every grade colour (.lc.g-a … .lc.g-f) at 4.5:1+ on a card and a fold\'s card — the line\'s dim a colour the stylesheet already has, no opacity (fix round 3; before: the red 4.36 / 4.11)', () => [!!tl && op === 1 && out.length === 0 && /color:\s*#d4d8df/.test(tl) && vr('gf') === '#ff5e57', { rule: tl, bad: out }]);
}

// ── F4. a stopped clock (fix round 4 — U-N1, the lead's ruling): the muted grey at full opacity, 4.5:1+ on a card and a fold's card, winning
//    over the grade colours by order, and no opacity under 1 left on any clock (1.29's half opacity put it at 2.3–4.0:1)
{
  const CSSv = load0(['CSS'], {}, FILE ? { file: FILE } : {}).CSS || '';
  const flat = CSSv.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = flat.split('}').map(r => r.split('{')).filter(x => x.length === 2).map(([sl, b], i) => [sl.trim().split(',').map(x => x.trim()), b.trim(), i]);
  const vr = n => (CSSv.match(new RegExp(`--${n}:\\s*(#[0-9a-fA-F]{6})`)) || [])[1];
  const hex = h => [0, 2, 4].map(i => parseInt(h.replace('#', '').slice(i, i + 2), 16));
  const Lum = c => { const a = c.map(x => x / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
  const ratio = (fg, bg) => { const x = Lum(hex(fg)), y = Lum(hex(bg)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const stp = rules.filter(([sl]) => sl.includes('.lc.stp') && sl.includes('.gclk.stp')).pop(), col = stp && (/color:\s*var\(--([a-z0-9]+)\)/.exec(stp[1]) || [])[1];
  const rC = col ? ratio(vr(col), vr('card')) : 0, rC2 = col ? ratio(vr(col), vr('card2')) : 0;
  const clockSel = /\.(lc|gclk|hgclk|lt|tl)\b/;
  const dim = rules.filter(([sl, b]) => sl.some(x => clockSel.test(x)) && /opacity:\s*0?\.\d/.test(b)).map(([sl, b]) => `${sl.join(',')} {${b}}`);
  const lastGrade = Math.max(...rules.filter(([sl]) => sl.some(x => /^\.lc\.g-[a-f]$/.test(x))).map(r => r[2]));
  const inh = rules.find(([sl, b]) => sl.some(x => /^\.lhd \.lc/.test(x)) && /!important/.test(b)); // (fix round 5 moved this: the head's running clock is --dim since U-N3, no longer inherit — still leaving the stopped one out)
  T('F4. a stopped clock (.lc.stp, .gclk.stp) is the muted grey at full opacity: 4.5:1+ on a card and a fold\'s card, after every grade colour (order, no !important), the tiles\' head clock\'s inherit leaving it out, and no opacity under 1 on any clock (fix round 4 — U-N1; before: opacity .5, 2.3–4.0:1)', () => [!!stp && col === 'mute' && !/opacity/.test(stp[1]) && !/!important/.test(stp[1]) && rC >= 4.5 && rC2 >= 4.5 && stp[2] > lastGrade && !!inh && inh[0].every(x => /:not\(\.stp\)/.test(x)) && dim.length === 0, { rule: stp && stp[1], card: +rC.toFixed(2), card2: +rC2.toFixed(2), dim, inh: inh && inh[0] }]);
}

// ── F5. a tile's head: the running clock and the stopped one told apart (fix round 5 — U-N3): the running one --dim, the stopped --mute,
//    each 4.5:1+ on a card and a fold's card (before: the running one inherited the head's --mute, so the two looked the same)
{
  const CSSv = load0(['CSS'], {}, FILE ? { file: FILE } : {}).CSS || '';
  const rules = CSSv.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map(r => r.split('{')).filter(x => x.length === 2).map(([sl, b]) => [sl.trim().split(',').map(x => x.trim()), b.trim()]);
  const vr = n => (CSSv.match(new RegExp(`--${n}:\\s*(#[0-9a-fA-F]{6})`)) || [])[1];
  const hex = h => [0, 2, 4].map(i => parseInt(h.replace('#', '').slice(i, i + 2), 16));
  const Lum = c => { const a = c.map(x => x / 255).map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
  const ratio = (fg, bg) => { const x = Lum(hex(fg)), y = Lum(hex(bg)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const run = rules.find(([sl]) => sl.includes('.lhd .lc:not(.stp)')), stp = rules.filter(([sl]) => sl.includes('.lc.stp')).pop();
  const cR = run && (/color:\s*var\(--([a-z0-9]+)\)/.exec(run[1]) || [])[1], cS = stp && (/color:\s*var\(--([a-z0-9]+)\)/.exec(stp[1]) || [])[1];
  const rr = c => ['card', 'card2'].map(b => +ratio(vr(c), vr(b)).toFixed(2));
  T('F5. a tile\'s head clock: running in --dim, stopped in --mute — two colours, each 4.5:1+ on a card and a fold\'s card (fix round 5 — U-N3)', () => [!!cR && !!cS && cR === 'dim' && cS === 'mute' && vr(cR) !== vr(cS) && [...rr(cR), ...rr(cS)].every(x => x >= 4.5), { running: cR && [cR, ...rr(cR)], stopped: cS && [cS, ...rr(cS)] }]);
}

// ── m6. the version ──
// (1.71.0: 1.70.12 or later — a later version carries the three parts on; the pin was 1.70.12 exactly)
const vOf = v => String(v || '').split('.').map(Number), vGe = (a, b) => { for (let i = 0; i < 3; i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); } return true; };
T('m6. @version 1.70.12 or later (the three parts, one release)', () => { const v = (/\/\/ @version\s+(\S+)\s*\n/.exec(SRC) || [])[1]; return [!!v && vGe(vOf(v), [1, 70, 12]), v]; });
done();
