// strips.js: what a side's page says, for the same states (words of the strip), to set two builds side by side. (from states.js) --file=<script> [--json=<out>] [--only=<sport>] [--v] : step 3's list. Every made-up state of a game in play asked of every screen that says a side's total, margin, own score, win chance or a yes / no about the end:
//  with the game on screen (its reading beside it): the Total and Spread tiles (ladTotCtx, ladMarCtx: the raw number), the Winner tile (winNowCore), the live cards (liveOf), the Projections tab's Final (projLive), the main screen's row and game page (hmPj), the side's stat page (sxEst, sxModel's A), the games list's row (multiOnTrack);
//  and with another game on screen (its reading in storage, the game on the day's list): the row, the stat page, the list's row.
// Prints every pair that is not the tile's to the rounding shown (0.05 of a point or goal; a chance: half a point of a hundred).
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path'), S0 = process.env.SCR || '/tmp/claude-0/s/146292039528/scratchpad', WT = process.env.WT || S0 + '/r5/wt33-one';
const arg = k => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : null; }, V = process.argv.includes('--v');
const FILE = arg('file') || WT + '/real-predictor.user.js', only = arg('only'), { load, hasName } = require(WT + '/tests/_script.js'), SRC = fs.readFileSync(FILE, 'utf8'), has = hasName(SRC);
const NM = ['cur', 'view', 'settings', 'trackPick', 'liveOf', 'ladTotCtx', 'ladMarCtx', 'winNowCore', 'projLive', 'hmGame', 'hmMdl', 'hmMdlNow', 'hmPj', 'hmPutL', 'hmDay', 'hmNow', 'hmGames', 'hmLiveLand', 'sxEst', 'sxEstTn', 'sxTonight', 'sxBlank', 'sxModel', 'sxPjStrip', 'sxStatBy', 'multiOnTrack', 'HM', 'glEntry', 'loadPreds', 'latestRec', 'otcOf', 'sxNsTwo', 'sxEnClk', 'liveBase', 'ladPct', 'sxPjNow', 'sxLend', 'winNowCore0', 'sxStats', 'SX_PARTS', 'sxUi'];
const store = { settings: { minConf: 60, learn: true, learnOn: true } }, X = load(NM.filter(n => has(n)), store, { src: SRC });
const PM = { nba: 12, wnba: 10, ncaam: 20, ncaaw: 10, nfl: 15, ncaaf: 15, nhl: 20, soccer: 45 }, RP = { nba: 4, wnba: 4, ncaam: 2, ncaaw: 4, nfl: 4, ncaaf: 4, nhl: 3, soccer: 2, mlb: 9, ncaabb: 9 }, OTM = { nba: 5, wnba: 5, ncaam: 5, ncaaw: 5, nfl: 10, nhl: 5 };
const ORD = n => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`, HOOPS = new Set(['nba', 'wnba', 'ncaam', 'ncaaw']);
let gid = 91000; const now0 = Date.now();
/** A clock: a number (the share of regulation gone), { p, m, s } a period and what it shows, { end: n } the break after period n, { ot: minutes left }, { so: 1 }, or { inn: 'Top 6th' }. */
function clock(sp, c) {
  const L = PM[sp], R = RP[sp];
  if (c.inn) { const n = +/\d+/.exec(c.inn)[0]; return { period: n, periodName: c.inn, timeRemainingMinutes: null, timeRemainingSeconds: null }; }
  if (c.so) return { period: R + 2, periodName: 'SO', timeRemainingMinutes: 0, timeRemainingSeconds: 0 };
  if (c.ot != null) return { period: R + 1, periodName: 'OT', timeRemainingMinutes: Math.floor(c.ot), timeRemainingSeconds: Math.round((c.ot % 1) * 60) };
  if (c.end) return { period: c.end, periodName: sp === 'soccer' ? 'Halftime' : c.end * 2 === R ? 'Halftime' : `End ${ORD(c.end)}`, timeRemainingMinutes: sp === 'soccer' ? 45 : 0, timeRemainingSeconds: 0 };
  if (c.p) return { period: c.p, periodName: sp === 'soccer' ? `${ORD(c.p)} Half` : ORD(c.p), timeRemainingMinutes: c.m, timeRemainingSeconds: c.s || 0 };
  return null;
}
const GN = { nba: 'Points', wnba: 'Points', ncaam: 'Points', ncaaw: 'Points', nfl: 'Points', ncaaf: 'Points', nhl: 'Goals', soccer: 'Goals', mlb: 'Runs', ncaabb: 'Runs' };
const st = []; const add = (nm, sp, pp, c, sc, o = {}) => st.push({ nm, sp, pp, c, sc, ...o });
// the NBA
add('NBA Q1 6:00, 14-16', 'nba', [112, 115], { p: 1, m: 6 }, [14, 16]);
add('NBA half, 50-55', 'nba', [112, 115], { end: 2 }, [50, 55]);
add('NBA half, rout 40-68', 'nba', [112, 115], { end: 2 }, [40, 68]);
add('NBA Q3 6:00, 75-78', 'nba', [112, 115], { p: 3, m: 6 }, [75, 78]);
add('NBA end Q3, 80-100', 'nba', [112, 115], { end: 3 }, [80, 100]);
add('NBA Q4 6:00, 95-93', 'nba', [112, 115], { p: 4, m: 6 }, [95, 93]);
add('NBA Q4 2:00, 104-110', 'nba', [112, 115], { p: 4, m: 2 }, [104, 110]);
add('NBA Q4 2:00, 104-104', 'nba', [112, 115], { p: 4, m: 2 }, [104, 104]);
add('NBA Q4 1:00, 104-107', 'nba', [112, 115], { p: 4, m: 1 }, [104, 107]);
add('NBA Q4 0:20, 108-110', 'nba', [112, 115], { p: 4, m: 0, s: 20 }, [108, 110]);
add('NBA end 4th level, 110-110', 'nba', [112, 115], { end: 4 }, [110, 110]);
add('NBA OT 2:30, 116-114', 'nba', [112, 115], { ot: 2.5 }, [116, 114]);
add('NBA read at the half 66-60, now Q4 6:00, 102-98', 'nba', [128, 121], { p: 4, m: 6 }, [102, 98], { live: { c: { end: 2 }, sc: [66, 60] } });
add('NBA read in Q3 80-62, now end Q3 88-70', 'nba', [118, 100], { end: 3 }, [88, 70], { live: { c: { p: 3, m: 4 }, sc: [80, 62] } });
// the WNBA
add('WNBA Q2 5:00, 30-26', 'wnba', [82, 84], { p: 2, m: 5 }, [30, 26]);
add('WNBA end Q3, 50-74', 'wnba', [82, 84], { end: 3 }, [50, 74]);
add('WNBA Q4 4:00, 70-72', 'wnba', [82, 84], { p: 4, m: 4 }, [70, 72]);
add('WNBA Q4 2:00, 76-81', 'wnba', [82, 84], { p: 4, m: 2 }, [76, 81]);
add('WNBA OT 3:00, 80-80', 'wnba', [82, 84], { ot: 3 }, [80, 80]);
// men's college
add("Men's 1st 8:00, 18-25", 'ncaam', [72, 76], { p: 1, m: 8 }, [18, 25]);
add("Men's half, 30-41", 'ncaam', [72, 76], { end: 1 }, [30, 41]);
add("Men's half, a fast game (its box), 44-41", 'ncaam', [72, 76], { end: 1 }, [44, 41], { box: [[17, 34, 5, 13, 5, 7, 6, 5], [15, 33, 4, 12, 7, 9, 5, 6]] });
add("Men's 2nd 10:00, 40-64", 'ncaam', [72, 76], { p: 2, m: 10 }, [40, 64]);
add("Men's 2nd 6:00, 60-58", 'ncaam', [72, 76], { p: 2, m: 6 }, [60, 58]);
add("Men's 2nd 2:00, 66-71", 'ncaam', [72, 76], { p: 2, m: 2 }, [66, 71]);
add("Men's 2nd 0:40, 70-71", 'ncaam', [72, 76], { p: 2, m: 0, s: 40 }, [70, 71]);
add("Men's OT 4:00, 75-75", 'ncaam', [72, 76], { ot: 4 }, [75, 75]);
add("Men's read at the half 41-29, now 2nd 8:00, 58-47", 'ncaam', [78, 66], { p: 2, m: 8 }, [58, 47], { live: { c: { end: 1 }, sc: [41, 29] } });
// women's college
add("Women's Q1 3:00, 10-14", 'ncaaw', [60, 70], { p: 1, m: 3 }, [10, 14]);
add("Women's end Q3, 38-66", 'ncaaw', [60, 70], { end: 3 }, [38, 66]);
add("Women's Q3 5:00, a slow game (its box), 28-31", 'ncaaw', [60, 70], { p: 3, m: 5 }, [28, 31], { box: [[11, 34, 2, 9, 4, 6, 5, 12], [12, 33, 3, 10, 4, 5, 4, 11]] });
add("Women's Q4 5:00, 50-54", 'ncaaw', [60, 70], { p: 4, m: 5 }, [50, 54]);
add("Women's Q4 1:00, 58-61", 'ncaaw', [60, 70], { p: 4, m: 1 }, [58, 61]);
// the NFL
add('NFL Q1 5:00, 0-7', 'nfl', [21, 24], { p: 1, m: 5 }, [0, 7]);
add('NFL half, 7-17', 'nfl', [21, 24], { end: 2 }, [7, 17]);
add('NFL Q3 5:00, 10-31', 'nfl', [21, 24], { p: 3, m: 5 }, [10, 31]);
add('NFL Q4 5:00, 17-20', 'nfl', [21, 24], { p: 4, m: 5 }, [17, 20]);
add('NFL Q4 2:00, 24-20', 'nfl', [21, 24], { p: 4, m: 2 }, [24, 20]);
add('NFL Q4 2:00, 20-20', 'nfl', [21, 24], { p: 4, m: 2 }, [20, 20]);
add('NFL OT 6:00, 23-23', 'nfl', [21, 24], { ot: 6 }, [23, 23]);
add('NFL read at the half 21-3, now Q4 10:00, 24-13', 'nfl', [33, 17], { p: 4, m: 10 }, [24, 13], { live: { c: { end: 2 }, sc: [21, 3] } });
// college football
add('CFB Q1 5:00, 7-7', 'ncaaf', [24, 31], { p: 1, m: 5 }, [7, 7]);
add('CFB half, 10-24', 'ncaaf', [24, 31], { end: 2 }, [10, 24]);
add('CFB end Q3, 10-45', 'ncaaf', [24, 31], { end: 3 }, [10, 45]);
add('CFB Q4 6:00, 24-28', 'ncaaf', [24, 31], { p: 4, m: 6 }, [24, 28]);
add('CFB Q4 1:30, 27-28', 'ncaaf', [24, 31], { p: 4, m: 1, s: 30 }, [27, 28]);
// the NHL
add('NHL after one, 0-0', 'nhl', [2.9, 3.2], { end: 1 }, [0, 0]);
add('NHL 2nd 10:00, 1-3', 'nhl', [2.9, 3.2], { p: 2, m: 10 }, [1, 3]);
add('NHL after two, 2-2', 'nhl', [2.9, 3.2], { end: 2 }, [2, 2]);
add('NHL 3rd 10:00, 1-4', 'nhl', [2.9, 3.2], { p: 3, m: 10 }, [1, 4]);
add('NHL 3rd 5:00, 2-3', 'nhl', [2.9, 3.2], { p: 3, m: 5 }, [2, 3]);
add('NHL 3rd 5:00, 2-2', 'nhl', [2.9, 3.2], { p: 3, m: 5 }, [2, 2]);
add('NHL 3rd 1:30, 2-3', 'nhl', [2.9, 3.2], { p: 3, m: 1, s: 30 }, [2, 3]);
add('NHL end 3rd level, 2-2', 'nhl', [2.9, 3.2], { end: 3 }, [2, 2]);
add('NHL OT 3:00, 2-2', 'nhl', [2.9, 3.2], { ot: 3 }, [2, 2]);
add('NHL read after one 3-0, now 3rd 12:00, 3-2', 'nhl', [4.6, 2.4], { p: 3, m: 12 }, [3, 2], { live: { c: { end: 1 }, sc: [3, 0] } });
// soccer
add("Soccer 20', 0-1", 'soccer', [1.2, 1.6], { p: 1, m: 20 }, [0, 1]);
add('Soccer half, 0-0', 'soccer', [1.2, 1.6], { end: 1 }, [0, 0]);
add("Soccer 60', 1-1, its box", 'soccer', [1.2, 1.6], { p: 2, m: 60 }, [1, 1], { box: [[1.9], [0.4]] });
add("Soccer 60', 0-3", 'soccer', [1.2, 1.6], { p: 2, m: 60 }, [0, 3]);
add("Soccer 75', 0-2", 'soccer', [1.2, 1.6], { p: 2, m: 75 }, [0, 2]);
add("Soccer 88', 1-1", 'soccer', [1.2, 1.6], { p: 2, m: 88 }, [1, 1]);
add("Soccer 90'+, 1-2", 'soccer', [1.2, 1.6], { p: 2, m: 90, s: 40 }, [1, 2]);
add("Soccer read at the half 2-0, now 70', 2-1", 'soccer', [2.8, 0.7], { p: 2, m: 70 }, [2, 1], { live: { c: { end: 1 }, sc: [2, 0] } });
// baseball
add('MLB bottom 3rd, 2-1', 'mlb', [4.2, 4.6], { inn: 'Bot 3rd' }, [2, 1]);
add('MLB top 7th, 5-2', 'mlb', [4.2, 4.6], { inn: 'Top 7th' }, [5, 2]);
add('MLB top 9th, 3-3', 'mlb', [4.2, 4.6], { inn: 'Top 9th' }, [3, 3]);
add('College baseball end 5th, 4-6', 'ncaabb', [6, 7], { inn: 'End 5th' }, [4, 6]);
// the clock at a bare 0:00: the period's end not called yet
add('NBA Q4 0:00 not called, 104-110', 'nba', [112, 115], { p: 4, m: 0, s: 0 }, [104, 110]);
add('NBA Q2 0:00 not called, 50-55', 'nba', [112, 115], { p: 2, m: 0, s: 0 }, [50, 55]);
add('NFL Q4 0:00 not called, 20-20', 'nfl', [21, 24], { p: 4, m: 0, s: 0 }, [20, 20]);
add('NHL 3rd 0:00 not called, 2-3', 'nhl', [2.9, 3.2], { p: 3, m: 0, s: 0 }, [2, 3]);
// no reading: the panel's own model alone (both sides' results held)
const MD = { mdl: 1 };
add('NBA Q3 6:00, 75-78, no reading', 'nba', [112, 115], { p: 3, m: 6 }, [75, 78], MD);
add('NBA Q4 2:00, 104-110, no reading', 'nba', [112, 115], { p: 4, m: 2 }, [104, 110], MD);
add("Men's half, 30-41, no reading", 'ncaam', [72, 76], { end: 1 }, [30, 41], MD);
add("Men's half, a fast game (its box), 44-41, no reading", 'ncaam', [72, 76], { end: 1 }, [44, 41], { ...MD, box: [[17, 34, 5, 13, 5, 7, 6, 5], [15, 33, 4, 12, 7, 9, 5, 6]] });
add("Women's Q4 5:00, 50-54, no reading", 'ncaaw', [60, 70], { p: 4, m: 5 }, [50, 54], MD);
add('WNBA end Q3, 50-74, no reading', 'wnba', [82, 84], { end: 3 }, [50, 74], MD);
add('NFL Q4 5:00, 17-20, no reading', 'nfl', [21, 24], { p: 4, m: 5 }, [17, 20], MD);
add('CFB half, 10-24, no reading', 'ncaaf', [24, 31], { end: 2 }, [10, 24], MD);
add('NHL 3rd 5:00, 2-2, no reading', 'nhl', [3, 3], { p: 3, m: 5 }, [2, 2], MD);
add("Soccer 60', 1-0, no reading", 'soccer', [1, 2], { p: 2, m: 60 }, [1, 0], MD);

const shareGone = (sp, c) => { const k = clock(sp, c), L = PM[sp], R = RP[sp]; if (c.ot != null || c.so) return 1; if (sp === 'soccer') return c.end ? 0.5 : c.m / 90; if (c.end) return c.end / R; return (k.period * L - c.m - (c.s || 0) / 60) / (R * L); };
function made(s) {
  const id = ++gid, A = id * 10 + 1, H = id * 10 + 2, g = { id, sport: s.sp, season: 2027, status: 'inprogress', ...clock(s.sp, s.c), clockDecimal: null, awayTeamScore: s.sc[0], homeTeamScore: s.sc[1], awayTeamId: A, homeTeamId: H, awayTeam: { id: A, key: 'AWY', name: 'Aways' }, homeTeam: { id: H, key: 'HOM', name: 'Homes' }, dateTime: new Date(now0 - 90 * 60e3).toISOString(), overUnder: null };
  const f0 = s.live ? 1 - shareGone(s.sp, s.live.c) : 1, lc = s.live ? clock(s.sp, s.live.c) : null, [pa, ph] = s.pp, win = ph + 1e-9 >= pa ? 'HOM' : 'AWY', at = now0 - (s.live ? 40 : 200) * 60e3;
  const rec = { v: 4, id: String(id), sport: s.sp, label: 'AWY @ HOM', kind: s.live ? 'live' : 'pre', at, ver: '1.84.52', start: g.dateTime, names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, frac: +f0.toFixed(4), fracRaw: +f0.toFixed(4), live: s.live ? { away: s.live.sc[0], home: s.live.sc[1], pnum: lc.period, period: lc.periodName, clock: `${lc.timeRemainingMinutes}:${String(lc.timeRemainingSeconds).padStart(2, '0')}` } : null,
    pred: { betsV: 99, projected_points: { away: pa, home: ph }, period_points: [], winner: { team: win, win_probability: 58 }, team_picks: [], player_props: [], player_projections: [], team_stats: [] } };
  const cols = HOOPS.has(s.sp) ? r => [['fg', `${r[0]}/${r[1]}`], ['3fg', `${r[2]}/${r[3]}`], ['fts', `${r[4]}/${r[5]}`], ['oreb', r[6]], ['to', r[7]], ['reb', 20], ['ast', 8]] : r => [['xg', r[0]], ['sh', 8], ['sot', 3], ['cor', 4]];
  const tb = s.box ? [A, H].map((t, i) => ({ teamId: t, statValues: cols(s.box[i]).map(([label, value]) => ({ label, value: String(value) })) })) : null;
  const sch = (us, them, c0) => [...Array(8)].map((_, i) => { const d = [3, -2, 5, -4, 1, 0, -3, 2][i], u = Math.max(0, Math.round(us + (us > 9 ? d : d / 3))), t = Math.max(0, Math.round(them - (us > 9 ? d : d / 3) + (i % 3 ? 0 : 1))); return [2027, `${u}-${t}`, 900 + i, i % 2 ? 'vs' : '@', ...(/^n(?:fl|caaf)$/.test(s.sp) ? ['SEC'] : [])]; });
  const x = s.mdl ? { v: 1, s: 2027, t: [A, H], k: ['AWY', 'HOM'], sch: { [A]: sch(pa, ph), [H]: sch(ph, pa) }, ...(HOOPS.has(s.sp) ? { fd: [[8, pa, ph], [8, ph, pa]] } : {}) } : null;
  return { id: String(id), g, rec: s.mdl ? null : rec, tb, key: `${s.sp}:${id}`, x };
}
const num = x => (x == null || !Number.isFinite(+x) ? null : +x), sumN = z => (z && z.nums && !z.done ? num(+z.nums.have + +z.nums.more) : null);
const setCur = o => Object.assign(X.cur, { game: null, sport: null, key: null, gameId: null, watch: null, livePeriods: null, liveBox: null, liveTeamBox: null, liveInjuries: null, boxAt: 0, boxMom: null, preds: {}, data: null, finalBox: null, finalBoxFor: null }, o);
const K0 = sp => (GN[sp] === 'Points' ? 'pts' : GN[sp] === 'Goals' ? 'g' : 'r'), side = (m, sp, i) => ({ k: 't', sp, id: String(i ? m.g.homeTeamId : m.g.awayTeamId), n: i ? 'Homes' : 'Aways', key: i ? 'HOM' : 'AWY', tid: String(i ? m.g.homeTeamId : m.g.awayTeamId) });
const tr = f => { try { return f(); } catch (e) { return { err: String(e.message || e) }; } };
/** The lines a row and a page are asked at: beside the number, and further off either way. */
const LN = (sp, v) => { const w = GN[sp] === 'Points' ? [-6, -2, 0, 2, 6] : [-1, 0, 1]; return w.map(d => Math.floor(v) + 0.5 + d); };
/** What a page of a side says: its numbers, which way against each line, a yes / no's chance; one side's win from the page's own strip. */
function page(m, s, B) {
  const sp = s.sp, k0 = K0(sp), ask = (i, q) => tr(() => X.sxEst(side(m, sp, i), { part: 'full', ...q })), live = z => (z && z.live && z.v != null ? { v: +z.v } : z && z.err ? z : null), r = {};
  r.tot = live(ask(1, { stat: 'tot', lens: 'game', line: null })); r.mar = live(ask(1, { stat: 'mar', lens: 'game', line: null })); r.a = live(ask(0, { stat: k0, lens: 'for', line: null })); r.h = live(ask(1, { stat: k0, lens: 'for', line: null }));
  r.lt = B.tot.map(L => (ask(1, { stat: 'tot', lens: 'game', line: L }) || {}).lean); r.lm = B.mar.map(L => (ask(1, { stat: 'mar', lens: 'game', line: -L }) || {}).lean); r.la = B.a.map(L => (ask(0, { stat: k0, lens: 'for', line: L }) || {}).lean);
  for (const i of [0, 1]) r[i ? 'win' : 'winA'] = tr(() => { X.view.sx = { ...X.sxBlank(), mode: 't', sel: side(m, sp, i), stat: 'win', lens: 'game' }; const M = X.sxModel(); return M && M.A && M.A.k === 'live' ? { v: num(M.A.v), lean: M.A.lean || '' } : null; }); X.view.sx = null;
  for (const k of ['gto', 'gso', 'btts', 'cs', 'wrg', 'yrfi']) { const l = ['game', 'for'].find(x => { const z = X.sxStatBy(sp, 't', x, k, ''); return z && z.key === k; }); if (!l) continue; r[k] = tr(() => { const q = { stat: k, lens: l, part: 'full' }, t = X.sxTonight(side(m, sp, 1), q), z = t && t.s === 'done' ? { p: t.v } : X.sxEstTn(side(m, sp, 1), q, t && t.s === 'on' ? t.v : null); return z ? { p: num(z.yn ? z.v : z.p) } : null; }); }
  return r;
}
function row(m, s, B) { const G = X.hmNow(X.hmGames(s.sp).find(x => x.id === m.id)), o = (key, pid, lv) => tr(() => { const z = X.hmPj({ k: 't', sp: s.sp, gid: m.id, pid, tid: pid, key, S: { key, kind: 'n' }, lv, line: null }, G); return z ? { v: z.v, now: z.now ? 1 : 0, by: z.by, lean: z.lean } : null; }); return { tot: o('tot', G.h.id, null), mar: o('mar', G.h.id, null), lt: B.tot.map(L => (o('tot', G.h.id, L) || {}).lean), lm: B.mar.map(L => (o('mar', G.h.id, L) || {}).lean) }; }
const out = {}; const plain = h => String(h || '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
for (const s of st) {
  if (only && s.sp !== only) continue; const m = made(s), { g, rec, tb } = m, day = X.hmDay(), slot = s.live ? 'live' : 'pre', P = rec ? { [slot]: rec } : {};
  const j = { playerBoxScores: [], gameBoxScore: { teamBoxScores: tb || [] } }; store.flSt = m.x ? { [m.key]: { ask: Date.now(), ok: Date.now(), x: m.x } } : {};
  X.hmPutL(`${s.sp}|${day}`, { at: Date.now(), day, g: [X.hmGame(g, s.sp)], nt: new Map() }); store[`pred:${s.sp}:${m.id}`] = null;
  const all = tag => { const parts = ['full', ...((X.SX_PARTS[s.sp] || []).map(p => p.key).filter(k => /^(?:h1|h2|q1|q4|p1|p3|f5|i1)$/.test(k)))]; for (const lens of ['for', 'against', 'game']) for (const S of X.sxStats(s.sp, 't', lens)) { if (!(S.src === 'sc' || S.src === 'xt' || S.kind === 'bin')) continue; for (const part of parts) { let t = ''; try { X.view.sx = { ...X.sxBlank(), mode: 't', sel: side(m, s.sp, 1), stat: S.key, lens, part }; const M = X.sxModel(); t = M && M.st && M.st.key === S.key && M.part === part ? plain(X.sxPjStrip(M)) : 'other'; } catch (e) { t = 'ERR ' + (e.message || e); } if (t !== 'other') out[`${s.nm} · ${tag} · ${lens} ${S.key} ${part}`] = t; } } X.view.sx = null; };
  setCur({ game: g, sport: s.sp, key: m.key, gameId: m.id, watch: { sport: s.sp, id: g.id }, liveBox: [], liveTeamBox: tb, liveInjuries: [], boxAt: tb ? Date.now() : 0, preds: P, data: rec }); all('on screen');
  setCur({}); if (rec) { store[`pred:${s.sp}:${m.id}${s.live ? ':live' : ''}`] = JSON.parse(JSON.stringify(rec)); store.gamesIdx = { v: 1, g: { [m.key]: X.glEntry(s.sp, m.id, P) } }; } X.HM.lv++; if (tb) X.hmLiveLand(X.hmGames(s.sp)[0], j); all('another on screen');
  delete store[`pred:${s.sp}:${m.id}`]; delete store[`pred:${s.sp}:${m.id}:live`]; delete store.gamesIdx;
}
fs.writeFileSync(arg('json'), JSON.stringify(out, null, 1)); console.log(`${Object.keys(out).length} strips · ${FILE}`);
