// 1.84.61 — one number on every screen (the model remaster, step 3, second half). 82 made-up games in play, ten of them with no reading, in every
// team sport: the total, the margin, each side's own score, who wins and the yes / no questions about the end, asked of the tiles, the cards, the
// Projections tab, the main screen's row, a side's page and a games list's row, with the game on screen and with another one on screen. Each pair must
// be the tile's number to the rounding shown (0.05 of a point or goal, half a point of a hundred), and each arrow stand with the card's chance.
// Then the parts of a game: they add up to its Final and say what their own cards say. RP_FILE=<an older copy>: 1.84.60 has 949 pairs apart.
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), { load, hasName, check, done } = require('./_script'), SRC = fs.readFileSync(FILE, 'utf8'), has = hasName(SRC);
const NM = ['stampRowPts', 'cur', 'view', 'settings', 'trackPick', 'liveOf', 'ladTotCtx', 'ladMarCtx', 'winNowCore', 'projLive', 'hmGame', 'hmMdl', 'hmMdlNow', 'hmPj', 'hmPutL', 'hmDay', 'hmNow', 'hmGames', 'hmLiveLand', 'sxEst', 'sxEstTn', 'sxTonight', 'sxBlank', 'sxModel', 'sxPjStrip', 'sxStatBy', 'multiOnTrack', 'HM', 'glEntry', 'loadPreds', 'latestRec', 'otcOf', 'sxNsTwo', 'sxEnClk', 'liveBase', 'ladPct', 'sxPjNow', 'sxLend', 'winNowCore0', 'flMem', 'momentGame', 'nhlQuiet', 'stampLive0', 'startFrac'];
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
const out = [];
for (const s of st) {
  const m = made(s), { g, rec, tb } = m, day = X.hmDay(), g0 = GN[s.sp], slot = s.live ? 'live' : 'pre', P = rec ? { [slot]: rec } : {};
  const j = { playerBoxScores: [], gameBoxScore: { teamBoxScores: tb || [] } }; if (m.x) { X.flMem.clear(); X.flMem.set(m.key, { ask: Date.now(), ok: Date.now(), x: m.x }); } // (as the free look keeps them)
 
  X.hmPutL(`${s.sp}|${day}`, { at: Date.now(), day, g: [X.hmGame(g, s.sp)], nt: new Map() }); store[`pred:${s.sp}:${m.id}`] = null;
  // --- the game on screen, its reading beside it (none: the panel's own model, as 🔍 has it)
  setCur({ game: g, sport: s.sp, key: m.key, gameId: m.id, watch: { sport: s.sp, id: g.id }, liveBox: [], liveTeamBox: tb, liveInjuries: [], boxAt: tb ? Date.now() : 0, preds: P, data: rec });
  const N = X.sxPjNow(s.sp), rl = rec || (N && N.rl); if (!rl) { console.log(`no reading and no model of ${s.nm}`); continue; }
  const T = rec && X.ladTotCtx(rec), M = rec && X.ladMarCtx(rec), W = rec ? X.winNowCore(rec) : X.sxLend(s.sp, () => X.winNowCore0({ ...rl, pred: { ...rl.pred, winner: null } }, g, [], s.sp)), F = X.projLive(rl), fin = F && F.fin && F.fin.more && F.fin.more.every(Number.isFinite) ? F.fin.have.map((x, i) => +x + +F.fin.more[i]) : null;
  const base = (market, pick, team, c = 50) => ({ market, pick, team, counts: 'score', confidence: c, reason: '' }), tp = t => X.trackPick(t, false, rl, g, []), said = z => (!z ? null : z.done ? (z.done === 'won' ? 1 : z.done === 'lost' ? 0 : 0.5) : num(X.ladPct(z)) == null ? null : X.ladPct(z) / 100);
  const pT = T ? T.proj : fin ? fin[0] + fin[1] : s.sc[0] + s.sc[1], pM = M ? -M.mA : fin ? fin[1] - fin[0] : s.sc[1] - s.sc[0], B = { tot: LN(s.sp, pT), mar: LN(s.sp, pM), a: LN(s.sp, fin ? fin[0] : s.sc[0]).filter(x => x > 0) };
  const cT = L => said(tp(base(`Total ${g0}`, `Over ${L}`, 'game'))), cM = L => said(tp(base('Spread', `HOM ${-L > 0 ? '+' : ''}${-L}`, 'HOM'))), cA = L => said(tp(base('AWY Team Total', `Over ${L}`, 'AWY'))), L0 = Math.floor(pT) + 0.5;
  const w0 = +(rec && rec.pred.winner.win_probability) || 0, wt = rec && rec.pred.winner.team, mt = rec && base('Moneyline', wt, wt, w0); if (mt) { const g1 = s.live ? X.momentGame(rec, g) : { ...X.momentGame(rec, g), fracKnown: X.startFrac(s.sp) }; X.nhlQuiet(() => X.stampLive0({ team_picks: [mt], player_props: [] }, rec, g1, null)); } // (its own chance at the reading's moment, as run() stamps it)
  const mc = mt ? X.liveOf(mt, false, rec) : null, wn = s.sp !== 'golf' && mc ? { card: said(mc), tile: W ? said(wt === 'HOM' ? W.H : W.A) : null } : null;
  const on = { tile: { tot: rec ? T && T.proj : fin && fin[0] + fin[1], mar: rec ? M && -M.mA : fin && fin[1] - fin[0], win: W && said(W.H), winA: W && said(W.A) }, card: { tot: sumN(tp(base(`Total ${g0}`, `Over ${L0}`, 'game'))), mar: sumN(tp(base('Spread', 'HOM -0.5', 'HOM'))), a: sumN(tp(base('AWY Team Total', `Over ${Math.floor(fin ? fin[0] : s.sc[0]) + 0.5}`, 'AWY'))), h: sumN(tp(base('HOM Team Total', `Over ${Math.floor(fin ? fin[1] : s.sc[1]) + 0.5}`, 'HOM'))) },
    tab: fin && { tot: fin[0] + fin[1], mar: fin[1] - fin[0], a: fin[0], h: fin[1] }, wn, B, ct: B.tot.map(cT), cm: B.mar.map(cM), ca: B.a.map(cA),
    raw: { gto: said(tp(base(/^(?:mlb|ncaabb)$/.test(s.sp) ? 'Extra Innings' : 'Overtime', 'Yes', 'game'))), gso: s.sp === 'nhl' ? said(tp(base('Shootout', 'Yes', 'game'))) : null, wrg: s.sp === 'nhl' ? said(tp(base('60 Minute Line', 'HOM', 'HOM'))) : null, btts: s.sp === 'soccer' ? said(tp(base('Both Teams To Score', 'Yes', 'game'))) : null, cs: s.sp === 'soccer' ? said(tp(base('AWY Team Total', 'Under 0.5', 'AWY'))) : null, yrfi: /^(?:mlb|ncaabb)$/.test(s.sp) ? said(tp(base('Run in 1st Inning', 'Yes', 'game'))) : null },
    row: row(m, s, B), page: page(m, s, B), list: rec ? X.multiOnTrack({ sport: s.sp, id: m.id, key: m.key }, rec, { game: g, here: true }) : null };
  // --- another game on screen (none), its reading in storage, the game on the day's list
  setCur({}); if (rec) { store[`pred:${s.sp}:${m.id}${s.live ? ':live' : ''}`] = JSON.parse(JSON.stringify(rec)); store.gamesIdx = { v: 1, g: { [m.key]: X.glEntry(s.sp, m.id, P) } }; } X.HM.lv++;
  if (tb) X.hmLiveLand(X.hmGames(s.sp)[0], j);
  const off = { row: row(m, s, B), page: page(m, s, B), list: rec ? X.multiOnTrack({ sport: s.sp, id: m.id, key: m.key }, rec, { game: g, stats: tb ? j : null, at: Date.now() }) : null };
  delete store[`pred:${s.sp}:${m.id}`]; delete store[`pred:${s.sp}:${m.id}:live`]; delete store.gamesIdx;
  out.push({ nm: s.nm, sp: s.sp, mdl: !rec, on, off });
}
// ---- the pairs
const f1 = x => (x == null ? '–' : (Math.round(x * 10) / 10).toFixed(1)), f0 = x => (x == null ? '–' : `${Math.round(100 * x)}%`), lst = z => (z && z.a != null ? { tot: z.a + z.h, mar: z.h - z.a } : null), v = z => (z && !z.err ? z.v : null);
const pairs = {}, at = what => (pairs[what] = pairs[what] || { n: 0, bad: [], none: [] });
const put = (what, nm, a, b, chance, say = '') => { const P = at(what); P.n++; if (a == null && b == null) { P.n--; return; } if (a == null || b == null) { P.none.push(`${nm}: ${chance ? f0(a) : f1(a)}, there ${chance ? f0(b) : f1(b)}${say}`); return; } const d = Math.abs(a - b); if (d > (chance ? 0.0051 : 0.0501)) P.bad.push({ nm, a, b, d, chance, say }); };
/** An arrow against the chance the card has at that line: 55 in 100 and more one way, and the number itself on that side of the line. */
const arrow = (what, nm, c, num0, line, got, d = 1) => { const P = at(what); if (c == null || num0 == null || got === undefined || Math.abs(num0 - line) < 0.06) return; /* (a number on the line itself, to the rounding, leans neither way for certain) */ P.n++; const o = Math.max(c, 1 - c) < 0.55 - 1e-9 || (num0 - line) * (c - 0.5) < 0 ? '' : c > 0.5 ? 'o' : 'u'; if (o !== got) P.bad.push({ nm, a: c, b: null, d: Math.abs(c - 0.5), chance: 1, say: ` at ${line} arrow ${got || 'none'}, the chance's ${o || 'none'}` }); };
/** Who wins: a side from 55 in 100 of its own ('o' for the page's side, 'u' for the other — a level end, a draw, is neither's), and the margin on that side of nought. */
const wins = (what, nm, us, th, mar, got) => { const P = at(what); if (us == null || th == null || got === undefined) return; P.n++; const o = us >= 0.55 - 1e-9 && mar >= 0 ? 'o' : th >= 0.55 - 1e-9 && mar <= 0 ? 'u' : ''; if (o !== got) P.bad.push({ nm, a: us, b: null, d: Math.max(us, th) - 0.5, chance: 1, say: ` (the other ${f0(th)}, margin ${f1(mar)}) arrow ${got || 'none'}, the chance's ${o || 'none'}` }); };
for (const o of out) {
  const { on, off, nm } = o, t = on.tile;
  put('1 card: total', nm, t.tot, on.card.tot); put('1 card: margin', nm, t.mar, on.card.mar); if (on.wn) put('1 winner card (at the reading\'s own chance) against the Winner tile', nm, on.wn.tile, on.wn.card, 1);
  put('2 Projections tab: total', nm, t.tot, on.tab && on.tab.tot); put('2 Projections tab: margin', nm, t.mar, on.tab && on.tab.mar); put('2 team total card / tab: away', nm, on.card.a, on.tab && on.tab.a); put('2 team total card / tab: home', nm, on.card.h, on.tab && on.tab.h);
  for (const [w, Z] of [['on screen', on], ['another game on screen', off]]) {
    put(`3 row (${w}): total`, nm, t.tot, Z.row.tot && Z.row.tot.now ? Z.row.tot.v : null, 0, Z.row.tot ? ` (says ${f1(Z.row.tot.v)}${Z.row.tot.now ? '' : ', not "now"'})` : ''); put(`3 row (${w}): margin`, nm, t.mar, Z.row.mar && Z.row.mar.now ? Z.row.mar.v : null);
    on.B.tot.forEach((L, i) => arrow(`3 row (${w}): total's arrow`, nm, on.ct[i], t.tot, L, Z.row.lt[i])); on.B.mar.forEach((L, i) => arrow(`3 row (${w}): margin's arrow`, nm, on.cm[i], t.mar, L, Z.row.lm[i]));
    put(`4 page (${w}): total`, nm, t.tot, v(Z.page.tot)); put(`4 page (${w}): margin`, nm, t.mar, v(Z.page.mar)); put(`4 page (${w}): away's own score`, nm, on.tab && on.tab.a, v(Z.page.a)); put(`4 page (${w}): home's own score`, nm, on.tab && on.tab.h, v(Z.page.h)); put(`4 page (${w}): win, its margin`, nm, t.mar, v(Z.page.win));
    on.B.tot.forEach((L, i) => arrow(`4 page (${w}): total's arrow`, nm, on.ct[i], t.tot, L, Z.page.lt[i])); on.B.mar.forEach((L, i) => arrow(`4 page (${w}): margin's arrow`, nm, on.cm[i], t.mar, L, Z.page.lm[i])); on.B.a.forEach((L, i) => arrow(`4 page (${w}): own score's arrow`, nm, on.ca[i], on.tab ? on.tab.a : 0, L, Z.page.la[i]));
    for (const [k, w2] of [['gto', 'overtime'], ['gso', 'a shoot-out'], ['wrg', 'win in regulation'], ['btts', 'both to score'], ['cs', 'clean sheet'], ['yrfi', 'a run in the 1st']]) if (Z.page[k] !== undefined) put(`5 page (${w}): ${w2}, chance`, nm, on.raw[k], Z.page[k] && Z.page[k].p, 1);
    if (Z.page.win && !Z.page.win.err) wins(`6 page (${w}): who wins, against the Winner tile`, nm, t.win, t.winA, t.mar, Z.page.win.lean); if (Z.page.winA && !Z.page.winA.err) wins(`6 page (${w}): who wins, against the Winner tile`, nm, t.winA, t.win, -t.mar, Z.page.winA.lean);
    if (!o.mdl) { put(`7 games list's row (${w}): total`, nm, t.tot, lst(Z.list) && lst(Z.list).tot); put(`7 games list's row (${w}): margin`, nm, t.mar, lst(Z.list) && lst(Z.list).mar); }
  }
}
const errs = JSON.stringify(out).match(/"err":"[^"]*"/g) || [];
check('0 every screen answered', !errs.length, [...new Set(errs)].slice(0, 4).join(' '));
for (const [k, P] of Object.entries(pairs)) { if (/win in regulation, chance/.test(k)) continue; /* (the page says a side's win in regulation as a margin and a lean, never as this chance) */ const w = P.bad.slice().sort((a, b) => b.d - a.d); check(`${k}: ${P.n} asked, all the tile's`, !P.bad.length, `${P.bad.length} differ: ${w.slice(0, 4).map(x => JSON.stringify(x)).join(' ')}`); }

// ---- the parts of a game: the rows a reading wrote don't add up to its own score to the point, and the game moves its rest
{ const ROWS = { nba: [['Q1', 28, 29], ['Q2', 28, 28], ['Q3', 29, 30], ['Q4', 27, 27]], wnba: [['Q1', 20, 21], ['Q2', 21, 21], ['Q3', 20, 22], ['Q4', 20, 21]], ncaaw: [['Q1', 15, 17], ['Q2', 15, 18], ['Q3', 14, 17], ['Q4', 16, 19]], ncaam: [['H1', 33, 35], ['H2', 38, 41]], nfl: [['Q1', 4, 5], ['Q2', 7, 7], ['Q3', 4, 5], ['Q4', 6, 7]], ncaaf: [['Q1', 6, 8], ['Q2', 7, 9], ['Q3', 5, 7], ['Q4', 6, 8]] }, LAB = { Q1: '1st Quarter', Q2: '2nd Quarter', Q3: '3rd Quarter', Q4: '4th Quarter', H1: '1st Half', H2: '2nd Half' };
  /** The part's own total card, stamped with its row as run() stamps it at the save. */
  const cardsOf = (rec, sp, R, g) => { const L = R.map(([p, a, h]) => ({ p, market: `${LAB[p]} Total`, pick: `Over ${sp === 'nfl' || sp === 'ncaaf' ? 99.5 : 199.5}`, team: 'game', counts: 'score', confidence: 50, projection: a + h, reason: '' })); const r2 = { ...rec, pred: { ...rec.pred, team_picks: L } }, g0 = X.momentGame(r2, { awayTeamId: g.awayTeamId, homeTeamId: g.homeTeamId }); X.stampRowPts(r2.pred, sp, rec.names, null, 1, pts => { const r3 = { ...r2, pred: { ...r2.pred, projected_points: pts } }; return { track: t => X.nhlQuiet(() => X.trackPick(t, false, r3, g0, [])) }; }); return new Map(L.map(t => [t.p, t])); };
  const off = [], cards = [], own = []; let n = 0, nc = 0;
  for (const s of st) { const R = ROWS[s.sp]; if (!R || s.mdl || s.live || s.c.ot != null || (s.c.end || s.c.p) >= RP[s.sp] && s.c.end || (s.c.p && !s.c.m && !s.c.s)) continue; const m = made(s), rec = m.rec; rec.pred.period_points = R.map(([period, away, home]) => ({ period, away, home }));
    const gone = s.c.end || s.c.p - 1, done0 = i => (gone ? s.sc[i] / gone * (s.c.end ? 1 : (gone + 0.0) / (gone + (1 - (s.c.m + (s.c.s || 0) / 60) / PM[s.sp]))) : 0), per = R.map((x, k) => (k < gone ? { label: ORD(k + 1), awayTeamScore: Math.round(done0(0)), homeTeamScore: Math.round(done0(1)) } : { label: ORD(k + 1), awayTeamScore: null, homeTeamScore: null })); if (!s.c.end) { const sum = i => per.slice(0, gone).reduce((t, r) => t + (i ? r.homeTeamScore : r.awayTeamScore), 0); per[gone].awayTeamScore = s.sc[0] - sum(0); per[gone].homeTeamScore = s.sc[1] - sum(1); } else { const sum = i => per.slice(0, gone - 1).reduce((t, r) => t + (i ? r.homeTeamScore : r.awayTeamScore), 0); per[gone - 1].awayTeamScore = s.sc[0] - sum(0); per[gone - 1].homeTeamScore = s.sc[1] - sum(1); }
    setCur({ game: m.g, sport: s.sp, key: m.key, gameId: m.id, watch: { sport: s.sp, id: m.g.id }, liveBox: [], liveInjuries: [], livePeriods: per, boxAt: Date.now(), preds: { pre: rec }, data: rec }); const P = X.projLive(rec); if (!P || !P.fin || !P.part) continue;
    const C = rec.pred.period_points.map(x => P.part(x)), num1 = (v, i) => (!v ? null : v.state === 'done' ? v.got[i] : v.state === 'next' ? v.proj && v.proj[i] : v.have[i] + v.more[i]), fin = [0, 1].map(i => P.fin.have[i] + P.fin.more[i]), ot = [0, 1].map(i => (P.ot && P.ot.more ? +P.ot.more[i] || 0 : 0));
    n++; for (const i of [0, 1]) { const t = C.reduce((a, v) => a + (num1(v, i) ?? NaN), 0) + ot[i], d = Math.abs(t - fin[i]); if (!(d < 0.011)) off.push([s.nm, i, +t.toFixed(3), +fin[i].toFixed(3)]); }
    const K = cardsOf(rec, s.sp, R, m.g); C.forEach((v, k) => { if (!v || v.state === 'done') return; const want = num1(v, 0) + num1(v, 1), z = X.trackPick(K.get(R[k][0]), false, rec, m.g, []); if (!z || !z.nums) return; nc++; const got = +z.nums.have + +z.nums.more; if (Math.abs(got - want) > 0.0501) cards.push([s.nm, R[k][0], +want.toFixed(2), +got.toFixed(2)]); }); }
  check(`8 the parts add up to the Final, both sides, in ${n} states of six leagues`, n > 25 && !off.length, JSON.stringify(off.slice(0, 5)));
  check(`9 …and each part to come, or being played, says what its own total card says (${nc})`, nc > 40 && !cards.length, JSON.stringify(cards.slice(0, 5)));
  for (const sp of Object.keys(ROWS)) { const m = made({ nm: 'own', sp, pp: ({ nba: [112, 115], wnba: [82, 84], ncaaw: [60, 70], ncaam: [72, 76], nfl: [21, 24], ncaaf: [24, 31] })[sp], c: { p: 1, m: PM[sp] }, sc: [0, 0] }); m.rec.pred.period_points = ROWS[sp].map(([period, away, home]) => ({ period, away, home })); setCur({ game: m.g, sport: sp, key: m.key, gameId: m.id, watch: { sport: sp, id: m.g.id }, liveBox: [], liveInjuries: [], livePeriods: null, boxAt: Date.now(), preds: { pre: m.rec }, data: m.rec }); const K = cardsOf(m.rec, sp, ROWS[sp], m.g); for (const [p, a, h] of ROWS[sp].slice(1)) { const z = X.trackPick(K.get(p), false, m.rec, m.g, []); if (z && z.nums && Math.abs(z.nums.have + z.nums.more - a - h) > 0.02) own.push([sp, p, a + h, z.nums.have + z.nums.more]); } }
  check('10 as the game begins each part says the row as the reading wrote it (guard)', !own.length, JSON.stringify(own)); }
done();
