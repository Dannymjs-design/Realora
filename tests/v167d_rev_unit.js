// 1.67.0 (d) — the review's findings, one check each that fails on the build before the fix:
//   d1  a box first drawn later than it was read (the background's, put back by bglSeed; a reading's own) is put in the half / quarter of
//       the board it was read at — never the clock at the draw — so the 3rd's last box never becomes the 4th's start (cbfMoment)
//   d2  a schedule Real didn't answer ([]) or a season's opener (0 games) is never "a thin schedule" (cbKeep's floor: one game listed)
//   d3  the foul game's clock is the LIVE line's ("0:52.8", not "0:53") and runs with it (.gclk)
//   d4  the rout's 2nd half in play goes by tonight's margin at the half, from the half to 5 minutes into the 2nd half (CB_ROUT_IN)
//   d5  a final the panel saw, with no game on screen: nothing under the tiles
//   d6  the rout's halves are this season's alone (perTeam holds this season's and last)
// The boxes are v167d_unit.js's (Real's own from Dec 17 2026, trimmed); the season rows MEM's and TEX's as Real listed them, the timelines
// made up.
//   node tests/v167d_rev_unit.js        (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on the build before the fix; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** A check whose body may throw (a name the copy lacks): a throw is WRONG, with its message. f → [ok, got]. */
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener() {}, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDoc = () => { const root = mkEl(); return { createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; };
const NAMES = ['cbLiveHtml', 'cbfNow', 'cbfRead', 'cbgTxt', 'cbKeep', 'cbHtml', 'cbfMem', 'bglSnap', 'bglSeed', 'boardSig', 'LG_HOOPS'];
const fresh = (more = []) => load(['cur', 'view', 'settings', ...NAMES, ...more], { settings: { totalsHigh: true, minConf: 60, open: true, learn: true } }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });
const call = (S, n, ...a) => { try { return S[n](...a); } catch (e) { return `threw ${e && e.message}`; } };

// ── Real's boxes (v167d_unit.js's): [player, team, minutes, seconds, fouls, free throws made, attempted] ──
const FX = {
  // women's, DUKE (150) @ UCLA (26): the 3rd with 0:19 left (DUKE 13, UCLA 11), the break before the 4th (13 and 12: UCLA fouled in the
  // 3rd's last 19 s) and the 4th with 0:29 left (18, 16)
  w3: [[22, 150, 21, 45, 1, 0, 0], [23, 150, 17, 6, 2, 2, 2], [24, 150, 21, 42, 1, 0, 0], [25, 26, 23, 26, 1, 1, 1], [26, 26, 24, 2, 1, 2, 2], [28, 150, 21, 8, 2, 0, 2], [27, 150, 11, 42, 2, 4, 6], [30, 26, 25, 12, 0, 2, 2], [29, 150, 21, 32, 0, 0, 0], [31, 150, 12, 15, 2, 0, 0], [32, 150, 17, 18, 3, 0, 0], [33, 26, 16, 0, 1, 0, 0], [34, 26, 20, 41, 2, 0, 0], [35, 26, 18, 26, 1, 0, 0], [36, 26, 3, 39, 2, 0, 0], [37, 26, 18, 30, 3, 1, 4], [38, 150, 5, 25, 0, 0, 0]],
  wq: [[22, 150, 21, 45, 1, 0, 0], [23, 150, 17, 6, 2, 2, 2], [24, 150, 21, 22, 1, 0, 0], [25, 26, 23, 46, 1, 1, 1], [26, 26, 24, 22, 1, 2, 2], [27, 150, 11, 42, 2, 5, 8], [28, 150, 21, 28, 2, 0, 2], [29, 150, 21, 32, 0, 0, 0], [30, 26, 25, 12, 0, 2, 2], [31, 150, 12, 15, 2, 0, 0], [32, 150, 17, 18, 3, 0, 0], [33, 26, 15, 41, 1, 0, 0], [34, 26, 20, 21, 3, 0, 0], [35, 26, 18, 46, 1, 0, 0], [36, 26, 3, 19, 2, 0, 0], [37, 26, 18, 30, 3, 1, 4], [38, 150, 5, 25, 0, 0, 0]],
  w4: [[22, 150, 31, 16, 2, 0, 0], [24, 150, 24, 47, 2, 1, 2], [25, 26, 33, 17, 2, 1, 2], [26, 26, 31, 33, 2, 3, 4], [23, 150, 25, 38, 3, 2, 2], [27, 150, 20, 13, 3, 5, 8], [28, 150, 28, 31, 3, 0, 2], [29, 150, 21, 32, 0, 0, 0], [32, 150, 23, 30, 3, 0, 0], [30, 26, 30, 23, 0, 2, 2], [37, 26, 26, 11, 4, 2, 5], [31, 150, 16, 38, 2, 0, 0], [35, 26, 24, 52, 2, 0, 0], [33, 26, 21, 30, 1, 0, 0], [34, 26, 26, 26, 3, 0, 0], [36, 26, 3, 19, 2, 0, 0], [38, 150, 5, 25, 0, 0, 0]],
};
const KEYS = { 150: 'DUKE', 26: 'UCLA' }, WDT = '2026-12-18T02:00:00.000Z';
const boxOf = (list, sport, dt) => list.map(([p, tid, mm, ss, pf, ftm, fta]) => ({ id: 8000 + p, sport, playerId: 500 + p, teamId: tid, gameStatus: 'inprogress', dateTime: dt, minutes: mm, seconds: ss, started: 0,
  statValues: [{ label: 'min', value: mm }, { label: 'pts', value: 2 }, { label: 'pf', value: pf }, { label: 'fts', value: `${ftm}/${fta}` }], player: { id: 500 + p, firstName: `P${p}`, lastName: 'Test' }, team: { key: KEYS[tid] } }));
const wGame = (per, mm, ss, a, h, x = {}) => ({ id: 9102, sport: 'ncaaw', season: 2027, status: 'inprogress', isClosed: false, dateTime: WDT, awayTeamId: 150, homeTeamId: 26, awayTeam: { id: 150, key: 'DUKE', name: 'Duke' }, homeTeam: { id: 26, key: 'UCLA', name: 'UCLA' },
  period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h, ...x });
const wRec = (x = {}) => ({ at: Date.now() - 3 * 3600e3, kind: 'pre', sport: 'ncaaw', label: 'DUKE @ UCLA', names: { a: ['DUKE', 'Duke'], h: ['UCLA', 'UCLA'] }, pred: { winner: { team: 'DUKE', projected_score: 'DUKE 66 - UCLA 61' }, projected_points: { away: 66, home: 61 } }, ...x });
const WKEY = 'ncaaw:9102';
/** The game on screen with its box, as readLiveBox0 leaves it: the box just read beside this very board (cur.boxMom). */
const landed = (S, g, list, rec) => { const box = boxOf(list, 'ncaaw', WDT), now = Date.now(); Object.assign(S.cur, { game: g, sport: 'ncaaw', key: WKEY, gameId: g.id, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: box, liveTeamBox: [], livePeriods: [], liveInjuries: [], boxAt: now, boxMom: { at: now, key: WKEY, where: S.boardSig(g), rows: null } }); try { S.cbfRead(box, g); } catch { /* the copy's own */ } return box; };
const draw = (S, g, rec) => { S.cur.game = g; try { return txt(S.cbLiveHtml(g, rec)); } catch (e) { return `threw ${e.message}`; } };

// ── d1. the background's box from the 3rd's last seconds, put back on coming back to the game in the 4th's first 30 s ──
const g3 = wGame(3, 0, 19, 46, 36, { clockDecimal: '19.9' }), g945 = wGame(4, 9, 45, 47, 36), g940 = wGame(4, 9, 40, 47, 36), g029 = wGame(4, 0, 29, 61, 54);
for (const [n, where] of [['the board it was read at kept (statsWhere)', true], ['no board kept (a snapshot from before 1.63.15)', false]]) {
  const S = fresh(), rec = wRec();
  T(`d1. back on DUKE @ UCLA at 4th 9:45 — ${n}: the background's 3rd-quarter box (2.5 min old) put back, the 4th's count from the break's box all the same: "UCLA 4 (DUKE shoots two from the next)", never "UCLA 5"`, () => {
    const at = Date.now() - 150e3;
    S.bglSnap.set(WKEY, { at, game: g3, stats: { playerBoxScores: boxOf(FX.w3, 'ncaaw', WDT), gameBoxScore: { periods: null, teamBoxScores: [] }, stats: { injuries: [] } }, statsAt: at, statsWhere: where ? S.boardSig(g3) : '', fail: 0 });
    Object.assign(S.cur, { key: WKEY, sport: 'ncaaw', gameId: 9102, game: null, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: null, boxAt: 0, boxMom: null });
    S.bglSeed(WKEY); // (activate: the background's box on screen at once)
    const seeded = S.cur.liveBox && S.cur.liveBox.length === FX.w3.length;
    const y0 = draw(S, g945, rec); // (run() reads /light and draws while the box on screen is still the background's)
    const kept = [...S.cbfMem].filter(([k]) => /\|4$/.test(k)).map(([k, v]) => `${k.split('|').slice(-2).join('|')}:${v.pf}`);
    landed(S, g940, FX.wq, rec); draw(S, g940, rec); // (the first fresh box of the 4th, UCLA's fouls as at the break)
    landed(S, g029, FX.w4, rec); const y = draw(S, g029, rec);
    return [seeded && y0 === '' && y.includes('UCLA 4 (DUKE shoots two from the next)') && !/UCLA 5 /.test(y), { seeded, y0, kept, y }];
  });
}
{
  const S = fresh(), rec = wRec();
  T('d1. (the reading\'s own box) a reading read at the 3rd\'s 0:19 whose box is drawn in the 4th\'s first 30 s: no 4th start kept from it', () => {
    const at = Date.now() - 70e3, box = boxOf(FX.w3, 'ncaaw', WDT);
    Object.assign(S.cur, { key: WKEY, sport: 'ncaaw', gameId: 9102, game: g945, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: box, livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: at, boxMom: { at, key: WKEY, where: S.boardSig(g3), rows: null } }); // (run(): cur.boxAt = readAt, the board the reading read beside)
    draw(S, g945, rec);
    const kept = [...S.cbfMem].filter(([k]) => /\|4$/.test(k));
    return [kept.length === 0, kept];
  });
  T('(guard) a box read at the break before the 4th, drawn later: its count is the 4th\'s start (the break\'s latest box)', () => {
    const S2 = fresh(), brk = wGame(4, 10, 0, 47, 36), at = Date.now() - 70e3, box = boxOf(FX.wq, 'ncaaw', WDT);
    Object.assign(S2.cur, { key: WKEY, sport: 'ncaaw', gameId: 9102, game: g945, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: box, livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: at, boxMom: { at, key: WKEY, where: S2.boardSig(brk), rows: null } });
    draw(S2, g945, rec); landed(S2, g029, FX.w4, rec); const y = draw(S2, g029, rec);
    return [y.includes('UCLA 4 (DUKE shoots two from the next)'), y];
  });
}

// ── d3. the foul game's clock: the LIVE line's, ticking with it ──
{
  const S = fresh(), rec = wRec({ cb: { v: 1, s: [{ ft: [72.5, 40] }, { ft: [70.1, 90] }], cf: null } });
  const g = wGame(4, 0, 52, 61, 54, { clockDecimal: '52.8' }); landed(S, g, FX.w4, rec);
  let h = ''; try { h = String(S.cbLiveHtml(g, rec)); } catch (e) { h = `threw ${e.message}`; }
  T('d3. 0:52.8 on Real\'s clock: "Foul game: UCLA down 7 with 0:52.8 left" — the LIVE line\'s "0:52.8", never "0:53"', () => [txt(h).includes('Foul game: UCLA down 7 with 0:52.8 left') && !/0:53/.test(h), txt(h)]);
  T('…and its clock runs with the LIVE line\'s (a .gclk, which tickLive writes the shown clock into)', () => [/<span class="gclk">0:52\.8<\/span>/.test(h), h.slice(0, 300)]);
  const g2 = wGame(4, 1, 41, 61, 54); landed(S, g2, FX.w4, rec);
  T('(guard) over a minute left: "1:41", as Real shows it', () => { const y = txt(S.cbLiveHtml(g2, rec)); return [y.includes('UCLA down 7 with 1:41 left'), y]; });
}

// ── d2, d4, d5, d6: what a college reading keeps, and what is drawn under the tiles — MEM @ TEX ──
const MEM = 235, TEX = 251, CF = { [MEM]: 'AAC', [TEX]: 'SEC' };
const OPP = { GCU: [901, 'WAC'], BAY: [902, 'B12'], JKST: [903, 'SWAC'], DAY: [904, 'A10'], WAKE: [905, 'ACC'], PSU: [906, 'B10'], EVAN: [907, 'MVC'], LOU: [908, 'ACC'], VAN: [909, 'SEC'], VCU: [910, 'A10'], ISU: [911, 'B12'], MIA: [912, 'ACC'], SMC: [913, 'WCC'], GTWN: [914, 'BE'], USI: [915, 'OVC'], SUU: [916, 'WAC'], GRAM: [917, 'SWAC'], GWEB: [918, 'BSO'], CHIC: [919, 'SWAC'] };
const tm = (k, id) => ({ id, key: k, name: k, conference: id === MEM || id === TEX ? CF[id] : OPP[k][1] });
let gid = 1000;
const fin = (ak, as, hk, hs, ar = null, hr = null) => { const aid = ak === 'MEM' ? MEM : ak === 'TEX' ? TEX : OPP[ak][0], hid = hk === 'MEM' ? MEM : hk === 'TEX' ? TEX : OPP[hk][0];
  return { id: ++gid, sport: 'ncaam', season: 2027, status: 'closed', isClosed: true, awayTeamId: aid, homeTeamId: hid, awayTeam: tm(ak, aid), homeTeam: tm(hk, hid), awayTeamScore: as, homeTeamScore: hs, awayTeamRank: ar, homeTeamRank: hr }; };
const MEM_ROWS = [fin('GCU', 84, 'MEM', 78), fin('MEM', 76, 'BAY', 90), fin('JKST', 57, 'MEM', 83), fin('MEM', 70, 'DAY', 78), fin('MEM', 88, 'WAKE', 85), fin('MEM', 83, 'PSU', 70), fin('EVAN', 62, 'MEM', 82), fin('LOU', 78, 'MEM', 98, 10), fin('MEM', 81, 'VAN', 105, null, 22), fin('VCU', 88, 'MEM', 89), fin('MEM', 80, 'ISU', 76, null, 18)];
const TEX_ROWS = [fin('MIA', 80, 'TEX', 85, 16, 3), fin('JKST', 41, 'TEX', 83), fin('TEX', 77, 'LOU', 64, 4, 7), fin('TEX', 76, 'SMC', 73), fin('GTWN', 83, 'TEX', 92), fin('USI', 61, 'TEX', 97), fin('SUU', 68, 'TEX', 92), fin('BAY', 72, 'TEX', 75), fin('GRAM', 62, 'TEX', 93), fin('GWEB', 50, 'TEX', 98), fin('CHIC', 59, 'TEX', 109)];
const sch = list => list.map(([sc, o, v]) => ({ s: 2027, sc, o, v }));
const MEM_SCHED = sch([['80-76', 'W', '@'], ['89-88', 'W', 'vs'], ['81-105', 'L', '@'], ['98-78', 'W', 'vs'], ['82-62', 'W', 'vs'], ['83-70', 'W', '@'], ['88-85', 'W', '@'], ['70-78', 'L', '@'], ['83-57', 'W', 'vs'], ['76-90', 'L', '@'], ['78-84', 'L', 'vs']]);
const TEX_SCHED = sch([['109-59', 'W', 'vs'], ['98-50', 'W', 'vs'], ['93-62', 'W', 'vs'], ['75-72', 'W', 'vs'], ['92-68', 'W', 'vs'], ['97-61', 'W', 'vs'], ['92-83', 'W', 'vs'], ['76-73', 'W', '@'], ['77-64', 'W', '@'], ['83-41', 'W', 'vs'], ['85-80', 'W', 'vs']]);
const tl = (a8, h8, a16, h16) => Array.from({ length: 17 }, (_, k) => (k <= 8 ? [Math.round((a8 * k) / 8), Math.round((h8 * k) / 8)] : [Math.round(a8 + ((a16 - a8) * (k - 8)) / 8), Math.round(h8 + ((h16 - h8) * (k - 8)) / 8)]));
const SUMS = {
  t1: { a: 919, h: TEX, tl: tl(20, 50, 60, 90), t: '2026-12-10T00:00:00Z' }, t2: { a: 918, h: TEX, tl: tl(18, 48, 52, 80), t: '2026-12-07T00:00:00Z' }, t3: { a: 917, h: TEX, tl: tl(25, 46, 60, 86), t: '2026-12-03T00:00:00Z' }, t4: { a: 912, h: TEX, tl: tl(40, 42, 80, 85), t: '2026-11-20T00:00:00Z' },
  m1: { a: MEM, h: 909, tl: tl(30, 48, 81, 105), t: '2026-12-09T00:00:00Z' }, m2: { a: MEM, h: 902, tl: tl(28, 45, 76, 90), t: '2026-11-25T00:00:00Z' }, m3: { a: MEM, h: 904, tl: tl(36, 38, 70, 78), t: '2026-11-28T00:00:00Z' },
  // last season's: TEX up 30 and 25 at the half, the 2nd halves +10 and +15 — another team's (d6)
  old1: { a: 930, h: TEX, tl: tl(20, 50, 50, 90), t: '2026-02-10T00:00:00Z' }, old2: { a: TEX, h: 931, tl: tl(55, 30, 95, 55), t: '2026-03-01T00:00:00Z' },
};
const stats = (ft, ftr, ppg, oppg, games = 11) => ({ season: 2027, games, stats: [{ label: 'ppg', value: String(ppg), rank: 50 }, { label: 'oppg', value: String(oppg), rank: 60 }, { label: 'ft%', value: String(ft), rank: ftr }] });
const PRE = { id: 9201, sport: 'ncaam', season: 2027, status: 'scheduled', dateTime: '2026-12-18T01:00:00.000Z', awayTeamId: MEM, homeTeamId: TEX, awayTeam: { id: MEM, key: 'MEM', name: 'Tigers', conference: 'AAC' }, homeTeam: { id: TEX, key: 'TEX', name: 'Longhorns', conference: 'SEC' },
  awayTeamRank: null, homeTeamRank: 2, awayWins: 7, awayLosses: 4, homeWins: 11, homeLosses: 0 };
const dOf = (x = {}) => ({ game: PRE, teamIds: [MEM, TEX], teamFeeds: [{ games: MEM_ROWS, statsInfo: stats(71.9, 228, 81.8, 79.7) }, { games: TEX_ROWS, statsInfo: stats(68.0, 375, 91.5, 64.8) }], teamData: [], key: [], feeds: [],
  flow: { sched: { [MEM]: MEM_SCHED, [TEX]: TEX_SCHED }, perTeam: { [TEX]: ['t1', 't2', 't3', 't4'], [MEM]: ['m1', 'm2', 'm3'] }, sums: SUMS }, ...x });
const NM = { a: ['MEM', 'Tigers', 'Memphis'], h: ['TEX', 'Longhorns', 'Texas'] };
const rOf = cb => ({ at: Date.now() - 3600e3, kind: 'pre', sport: 'ncaam', label: 'MEM @ TEX', names: NM, cb, pred: { winner: { team: 'TEX', projected_score: 'MEM 68 - TEX 84' }, projected_points: { away: 68.5, home: 84 } } });

// ── d2. a schedule Real didn't answer, and a season's opener ──
{
  const S = fresh();
  const a = call(S, 'cbKeep', dOf({ flow: { ...dOf().flow, sched: { [MEM]: [], [TEX]: TEX_SCHED } } }), 'ncaam');
  T('d2. MEM\'s schedule read failed ([]) while its season feed holds its 11 results: no thin schedule kept for MEM (never "Real lists only 0 of MEM\'s 11 games")', () => [a && a.s && !a.s[0].th, a && a.s && a.s[0].th]);
  const xa = txt(call(S, 'cbHtml', rOf(a)));
  T('…and none drawn', () => [!/Real lists only 0/.test(xa) && !/⚠/.test(xa), xa]);
  const op = { ...PRE, awayWins: 0, awayLosses: 0, homeWins: 0, homeLosses: 0 };
  const b = call(S, 'cbKeep', dOf({ game: op, teamFeeds: [{ games: [], statsInfo: stats(0, null, 0, 0, 0) }, { games: [] }], flow: { sched: { [MEM]: [], [TEX]: [] }, perTeam: {}, sums: {} } }), 'ncaam');
  T('d2. the season\'s opener (0 games: Real\'s season page says 0, or none at all): no thin schedule for either side', () => [b && b.s && !b.s[0].th && !b.s[1].th, b && b.s && [b.s[0].th, b.s[1].th]]);
  T('(guard) a side Real lists 3 of 11 games of is still thin [3, 11, 81.8, 79.7]', () => { const c = call(S, 'cbKeep', dOf({ flow: { ...dOf().flow, sched: { [MEM]: MEM_SCHED.slice(0, 3), [TEX]: TEX_SCHED } } }), 'ncaam'); return [c && String(c.s[0].th) === '3,11,81.8,79.7', c && c.s[0].th]; });
  T('(guard) a side with 2 games listed and no season page: still thin [2]', () => { const c = call(S, 'cbKeep', dOf({ teamFeeds: [{ games: MEM_ROWS.slice(0, 2) }, { games: TEX_ROWS, statsInfo: stats(68.0, 375, 91.5, 64.8) }], flow: { ...dOf().flow, sched: { [MEM]: MEM_SCHED.slice(0, 2), [TEX]: TEX_SCHED } } }), 'ncaam'); return [c && Array.isArray(c.s[0].th) && c.s[0].th[0] === 2, c && c.s[0].th]; });
  T('d2. …nor from a reading an earlier build kept with "0 listed": nothing drawn', () => { const y = txt(call(S, 'cbHtml', rOf({ v: 1, s: [{ th: [0, 11, 81.8, 79.7] }, {}], cf: null }))); return [!/Real lists only 0/.test(y), y]; });
}

// ── d6. the rout's halves: this season's alone ──
let CB = null;
{
  const S = fresh();
  CB = call(S, 'cbKeep', dOf(), 'ncaam');
  const two = call(S, 'cbKeep', dOf({ teamData: [null, null, null, null, { games: [{ id: 'old2', sport: 'ncaam', season: 2026, status: 'closed', isClosed: true, awayTeamId: TEX, homeTeamId: 931, awayTeamScore: 95, homeTeamScore: 55 }] }],
    flow: { ...dOf().flow, sched: { [MEM]: MEM_SCHED, [TEX]: [...TEX_SCHED, { g: 'old1', s: 2026, sc: '90-50', o: 'W', v: 'vs' }] }, perTeam: { [TEX]: ['old1', 'old2', 't1', 't2', 't3', 't4'], [MEM]: ['m1', 'm2', 'm3'] } } }), 'ncaam');
  T('d6. TEX\'s two routs of last season (one on its schedule, one on its recent games) left out: up 15+ at the half 3 times this season (+27.0, the 2nd half +1.0, 73.7 points) — never 5', () => [two && two.s && two.s[1].rt && String(two.s[1].rt.up) === '3,27,1,73.7', two && two.s && two.s[1].rt]);
  T('(guard) …and this season\'s as before', () => [CB && CB.s && String(CB.s[1].rt?.up) === '3,27,1,73.7' && String(CB.s[0].rt?.dn) === '2,-17.5,-1.5,100.5', CB && CB.s && [CB.s[1].rt, CB.s[0].rt]]);
  T('(guard) …nor are last season\'s home games counted at home (TEX 9-0, +27.6)', () => [two && String(two.s[1].hm) === '9,0,27.6', two && two.s[1].hm]);
}

// ── d4. the rout's 2nd half in play: tonight's margin at the half, from the half to 5 minutes into the 2nd half ──
{
  const S = fresh(), r = rOf(CB);
  const live = (mm, ss, a, h, rows) => { const g = { ...PRE, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h };
    Object.assign(S.cur, { game: g, sport: 'ncaam', key: 'ncaam:9201', gameId: 9201, preds: { pre: r }, livePeriods: rows.map(([la, x, y], k) => ({ label: la, sequence: k + 1, awayTeamScore: x, homeTeamScore: y })), boxMom: null }); return txt(call(S, 'cbHtml', r)); };
  const late = live(2, 40, 57, 75, [['1st', 34, 38], ['2nd', 23, 37]]);
  T('d4. TEX up 4 at the half, up 18 with 2:40 left: no rout line (tonight was no 15+ half, and the 2nd half is nearly played)', () => [!/TEX up 18/.test(late) && !/games up 15\+ at the half/.test(late), late]);
  const early = live(17, 30, 33, 60, [['1st', 30, 55], ['2nd', 3, 5]]);
  T('d4. TEX up 25 at the half, 2:30 into the 2nd half (up 27): "TEX up 25 at the half, up 27 now: in TEX\'s 3 games up 15+ at the half the 2nd half went TEX +1.0, 73.7 points in it …"', () => [early.includes("TEX up 25 at the half, up 27 now: in TEX's 3 games up 15+ at the half the 2nd half went TEX +1.0, 73.7 points in it (1st halves +27.0)"), early]);
  const mid = live(12, 0, 40, 70, [['1st', 30, 55], ['2nd', 10, 15]]);
  T('d4. 8 minutes into the 2nd half: no rout line (a whole half\'s points no longer what is left)', () => [!/games up 15\+ at the half/.test(mid), mid]);
  const brk = { ...PRE, status: 'inprogress', period: 1, periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 30, homeTeamScore: 55 };
  Object.assign(S.cur, { game: brk, livePeriods: [] });
  T('(guard) at the half itself, no period rows: "TEX up 25 at the half: …" (the score at the break)', () => { const y = txt(call(S, 'cbHtml', r)); return [y.startsWith("TEX up 25 at the half: in TEX's 3 games up 15+ at the half"), y]; });
}

// ── d5. a final the panel saw, the panel reopened on Real's home: no game on screen ──
{
  const S = fresh();
  const r = { ...rOf(CB), ended: true, graded: { at: Date.now() } };
  Object.assign(S.cur, { game: null, sport: 'ncaam', key: 'ncaam:9201', gameId: 9201, preds: { pre: r } });
  T('d5. a graded MEM @ TEX reading with no game on screen: nothing under the tiles (never its résumé, home court or projected rout)', () => { const y = txt(call(S, 'cbHtml', r)); return [y === '', y]; });
  const r2 = rOf(CB), r3 = { ...rOf(CB), kind: 'live', ended: true };
  Object.assign(S.cur, { preds: { pre: r2, live: r3 } });
  T('d5. …nor for the pre-game reading when a later reading of the game saw its final', () => { const y = txt(call(S, 'cbHtml', r2)); return [y === '', y]; });
  Object.assign(S.cur, { game: PRE, preds: { pre: r2 } });
  T('(guard) before the game: the résumé as before', () => { const y = txt(call(S, 'cbHtml', r2)); return [y.includes('MEM 7-4 (AAC) @ #2 TEX 11-0 (SEC)'), y]; });
}

done();
