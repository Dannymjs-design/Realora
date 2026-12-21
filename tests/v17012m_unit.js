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
  T('m1. a ★ on another line keeps its own badge (Under 228.5 beside the tile\'s 226.5), and so does the other side of the tile\'s line (Over 226.5) — not the same line', () => { const a = S.sldStarBadge('T', { L: 228.5, sd: 'under' }, w), b = S.sldStarBadge('T', { L: 226.5, sd: 'over' }, w), c = S.sldStarBadge('T', { L: 226.5, sd: 'under' }, w); return [/HOLDING UNDER X · 3 reads/.test(a) && /HOLDING UNDER X/.test(b) && c === '', [txt(a), txt(b), c]]; });
  T('m1. the spread: a ★ on another side or line keeps its own badge (SAC +2.5, OKC −3.5); the tile\'s own (OKC −2.5) none', () => { const w2 = s => (s > 0 ? 'Y' : 'N'), a = S.sldStarBadge('M', { X: 'a', v: 2.5 }, w2), b = S.sldStarBadge('M', { X: 'h', v: -3.5 }, w2), c = S.sldStarBadge('M', { X: 'h', v: -2.5 }, w2); return [/HOLDING/.test(a) && /HOLDING/.test(b) && c === '', [txt(a), txt(b), c]]; });
  // the tile's badge empty (its reads from before its line — d unknown): the ★ row keeps its own (tests/v17012s_unit.js 5e's case)
  const S2 = load(NAMES, { settings: { minConf: 60, totalsHigh: true } }), r2 = rec(); onScreen(S2, r2, game()); try { S2.mbToggle(r2.at, 'T1'); } catch { /* none */ }
  const m2 = B(S2, 'T'); if (m2) m2.reads = [{ v: 223.0 }, { v: 223.4 }, { v: 222.9 }];
  const t2 = (() => { try { return S2.ladTot(r2).html; } catch (e) { return `ERR ${e.message}`; } })();
  T('m1. (guard) the tile\'s badge empty: the ★ row on its line keeps its own ("HOLDING UNDER 226.5 · 3 reads (−3.4 avg)" inside .lmine.nolog)', () => [/class="lmine nolog"[^]*HOLDING UNDER 226\.5 · 3 reads \(−3\.4 avg\)/.test(t2) && !/data-sldb="nba:5\|T"[^>]*>HOLDING/.test(t2), txt(mine(t2))]);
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
    const X = FILE ? load(['cur', 'settings', 'trackPick'], { settings: { minConf: 60, totalsHigh: true } }) : mk(SRC), Y = mk(BASE);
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

// ── m6. the version ──
T('m6. @version 1.70.12 (the three parts, one release)', () => [/\/\/ @version\s+1\.70\.12\s*\n/.test(SRC), (/@version\s+(\S+)/.exec(SRC) || [])[1]]);
done();
