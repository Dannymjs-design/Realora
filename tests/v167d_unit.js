// 1.67.0 (d) — men's and women's college basketball's own: the team fouls of the half (men's) / the quarter (women's) and the bonus they
// give, the foul game late (each foul's trip to the line and about its points at the leader's free throws), and under the tiles the
// résumé (ranks, records, conferences, against ranked sides), home court, a thin schedule, a rout's 2nd half and its starters' minutes.
// The boxes are Real's own from the night of Dec 17 2026 (men's MORE @ TENN, women's DUKE @ UCLA), trimmed to what is read — each row's
// team, minutes, fouls and free throws, the players renumbered and unnamed; the season rows are MEM's and TEX's results as Real listed
// them, the timelines and game logs made up.
//   node tests/v167d_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.66.0; a name the copy lacks makes its checks fail, never the file stop)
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
const NAMES = ['cbLiveHtml', 'cbfNow', 'cbfRead', 'cbfWords', 'cbgTxt', 'cbKeep', 'cbHtml', 'cbfAt', 'LG_HOOPS'];
const fresh = (more = []) => load(['cur', 'view', 'settings', ...NAMES, ...more], { settings: { totalsHigh: true, minConf: 60, open: true, learn: true } }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });

// ── Real's boxes, trimmed: [player, team, minutes, seconds, fouls, free throws made, attempted] ──
const FX = {
  // men's, MORE (2413) @ TENN (2633): the 1st half with 3:46 left (TENN 7 team fouls, MORE 6)
  m1: [[1, 2633, 12, 41, 1, 1, 2], [2, 2633, 9, 26, 1, 4, 4], [3, 2633, 8, 3, 0, 0, 0], [4, 2633, 9, 0, 0, 0, 0], [5, 2633, 9, 59, 0, 2, 2], [6, 2413, 12, 59, 0, 2, 2], [7, 2413, 7, 0, 0, 1, 2], [8, 2633, 5, 51, 0, 0, 0], [9, 2413, 8, 20, 2, 0, 2], [10, 2633, 7, 58, 1, 0, 0], [11, 2633, 2, 16, 2, 0, 0], [12, 2413, 6, 28, 0, 0, 0], [13, 2633, 5, 29, 1, 0, 0], [14, 2413, 9, 4, 2, 0, 0], [15, 2633, 5, 11, 1, 0, 0], [16, 2413, 10, 42, 1, 0, 0], [17, 2413, 12, 30, 0, 0, 0], [18, 2633, 5, 11, 0, 0, 0], [19, 2413, 4, 35, 0, 0, 0], [20, 2413, 1, 39, 0, 0, 0], [21, 2413, 7, 47, 1, 0, 0]],
  // at the half (199.9 minutes a side — Real's minutes at a break come up a second or so short): 7 and 7
  mh: [[1, 2633, 15, 20, 1, 1, 2], [2, 2633, 9, 26, 1, 4, 4], [3, 2633, 9, 10, 0, 0, 0], [15, 2633, 7, 50, 1, 0, 0], [10, 2633, 10, 36, 1, 2, 2], [4, 2633, 9, 0, 0, 0, 0], [6, 2413, 16, 45, 0, 2, 2], [5, 2633, 13, 45, 0, 2, 2], [11, 2633, 3, 23, 2, 0, 0], [8, 2633, 6, 58, 0, 0, 0], [7, 2413, 8, 7, 0, 1, 2], [9, 2413, 10, 59, 2, 0, 2], [12, 2413, 6, 28, 0, 0, 0], [13, 2633, 6, 36, 1, 0, 0], [14, 2413, 10, 12, 2, 0, 0], [16, 2413, 13, 21, 1, 0, 0], [17, 2413, 16, 16, 0, 0, 0], [18, 2633, 7, 49, 0, 0, 0], [19, 2413, 4, 35, 0, 0, 0], [20, 2413, 4, 17, 1, 0, 0], [21, 2413, 8, 54, 1, 0, 0]],
  // the 2nd half with 16:09 left: TENN 8 for the game (1 this half), MORE 7 (0 this half)
  m2: [[1, 2633, 18, 49, 2, 1, 2], [2, 2633, 13, 17, 1, 4, 4], [10, 2633, 14, 28, 1, 2, 2], [5, 2633, 17, 36, 0, 2, 2], [3, 2633, 13, 1, 0, 0, 0], [15, 2633, 7, 50, 1, 0, 0], [6, 2413, 20, 36, 0, 2, 2], [4, 2633, 9, 0, 0, 0, 0], [11, 2633, 3, 23, 2, 0, 0], [8, 2633, 7, 20, 0, 0, 0], [7, 2413, 8, 7, 0, 1, 2], [9, 2413, 14, 50, 2, 0, 2], [14, 2413, 14, 3, 2, 0, 0], [12, 2413, 6, 28, 0, 0, 0], [13, 2633, 6, 36, 1, 0, 0], [16, 2413, 13, 21, 1, 0, 0], [17, 2413, 20, 7, 0, 0, 0], [18, 2633, 7, 49, 0, 0, 0], [20, 2413, 4, 40, 1, 0, 0], [19, 2413, 4, 35, 0, 0, 0], [21, 2413, 12, 23, 1, 0, 0]],
  // women's, DUKE (150) @ UCLA (26): the 3rd with 0:19 left (DUKE 13, UCLA 11 — Real's minutes add up to 29:59 already: they stood at
  // 30:00 all through the 3rd), the break before the 4th (13 and 12: UCLA fouled in the 3rd's last 19 s) and the 4th with 0:29 left (18, 16)
  w3: [[22, 150, 21, 45, 1, 0, 0], [23, 150, 17, 6, 2, 2, 2], [24, 150, 21, 42, 1, 0, 0], [25, 26, 23, 26, 1, 1, 1], [26, 26, 24, 2, 1, 2, 2], [28, 150, 21, 8, 2, 0, 2], [27, 150, 11, 42, 2, 4, 6], [30, 26, 25, 12, 0, 2, 2], [29, 150, 21, 32, 0, 0, 0], [31, 150, 12, 15, 2, 0, 0], [32, 150, 17, 18, 3, 0, 0], [33, 26, 16, 0, 1, 0, 0], [34, 26, 20, 41, 2, 0, 0], [35, 26, 18, 26, 1, 0, 0], [36, 26, 3, 39, 2, 0, 0], [37, 26, 18, 30, 3, 1, 4], [38, 150, 5, 25, 0, 0, 0]],
  wq: [[22, 150, 21, 45, 1, 0, 0], [23, 150, 17, 6, 2, 2, 2], [24, 150, 21, 22, 1, 0, 0], [25, 26, 23, 46, 1, 1, 1], [26, 26, 24, 22, 1, 2, 2], [27, 150, 11, 42, 2, 5, 8], [28, 150, 21, 28, 2, 0, 2], [29, 150, 21, 32, 0, 0, 0], [30, 26, 25, 12, 0, 2, 2], [31, 150, 12, 15, 2, 0, 0], [32, 150, 17, 18, 3, 0, 0], [33, 26, 15, 41, 1, 0, 0], [34, 26, 20, 21, 3, 0, 0], [35, 26, 18, 46, 1, 0, 0], [36, 26, 3, 19, 2, 0, 0], [37, 26, 18, 30, 3, 1, 4], [38, 150, 5, 25, 0, 0, 0]],
  w4: [[22, 150, 31, 16, 2, 0, 0], [24, 150, 24, 47, 2, 1, 2], [25, 26, 33, 17, 2, 1, 2], [26, 26, 31, 33, 2, 3, 4], [23, 150, 25, 38, 3, 2, 2], [27, 150, 20, 13, 3, 5, 8], [28, 150, 28, 31, 3, 0, 2], [29, 150, 21, 32, 0, 0, 0], [32, 150, 23, 30, 3, 0, 0], [30, 26, 30, 23, 0, 2, 2], [37, 26, 26, 11, 4, 2, 5], [31, 150, 16, 38, 2, 0, 0], [35, 26, 24, 52, 2, 0, 0], [33, 26, 21, 30, 1, 0, 0], [34, 26, 26, 26, 3, 0, 0], [36, 26, 3, 19, 2, 0, 0], [38, 150, 5, 25, 0, 0, 0]],
};
const KEYS = { 2633: 'TENN', 2413: 'MORE', 150: 'DUKE', 26: 'UCLA' };
const MDT = '2026-12-18T00:00:00.000Z', WDT = '2026-12-18T02:00:00.000Z';
/** Real's row shape (the fields read: who, whose side, minutes and seconds, the min / pf / fts columns); bump: player → extra fouls. */
const boxOf = (list, sport, dt, bump = {}) => list.map(([p, tid, mm, ss, pf, ftm, fta]) => ({ id: 8000 + p, sport, playerId: 500 + p, teamId: tid, gameStatus: 'inprogress', dateTime: dt, minutes: mm, seconds: ss, started: 0,
  statValues: [{ label: 'min', value: mm }, { label: 'pts', value: 2 }, { label: 'pf', value: pf + (bump[p] || 0) }, { label: 'fts', value: `${ftm}/${fta}` }], player: { id: 500 + p, firstName: `P${p}`, lastName: 'Test' }, team: { key: KEYS[tid] } }));
const mGame = (per, mm, ss, a, h, x = {}) => ({ id: 9101, sport: 'ncaam', season: 2027, status: 'inprogress', isClosed: false, dateTime: MDT, awayTeamId: 2413, homeTeamId: 2633, awayTeam: { id: 2413, key: 'MORE', name: 'Morehead State' }, homeTeam: { id: 2633, key: 'TENN', name: 'Tennessee' },
  period: per, periodName: ['', '1st', '2nd'][per] || 'OT', timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h, ...x });
const wGame = (per, mm, ss, a, h, x = {}) => ({ id: 9102, sport: 'ncaaw', season: 2027, status: 'inprogress', isClosed: false, dateTime: WDT, awayTeamId: 150, homeTeamId: 26, awayTeam: { id: 150, key: 'DUKE', name: 'Duke' }, homeTeam: { id: 26, key: 'UCLA', name: 'UCLA' },
  period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h, ...x });
const mRec = (x = {}) => ({ at: Date.now() - 3 * 3600e3, kind: 'pre', sport: 'ncaam', label: 'MORE @ TENN', names: { a: ['MORE', 'Morehead State'], h: ['TENN', 'Tennessee'] }, pred: { winner: { team: 'TENN', projected_score: 'MORE 58 - TENN 84' }, projected_points: { away: 58, home: 84 } }, ...x });
const wRec = (x = {}) => ({ at: Date.now() - 3 * 3600e3, kind: 'pre', sport: 'ncaaw', label: 'DUKE @ UCLA', names: { a: ['DUKE', 'Duke'], h: ['UCLA', 'UCLA'] }, pred: { winner: { team: 'DUKE', projected_score: 'DUKE 66 - UCLA 61' }, projected_points: { away: 66, home: 61 } }, ...x });
const onScreen = (S, sport, g, bx, rec) => Object.assign(S.cur, { game: g, sport, key: `${sport}:${g.id}`, gameId: g.id, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: bx, liveTeamBox: [], livePeriods: [], liveInjuries: [], boxAt: Date.now() });
/** S[n](...a), a throw (a name the copy lacks) as its text — so the file runs on to its end on a copy without these names. */
const call = (S, n, ...a) => { try { return S[n](...a); } catch (e) { return `threw ${e && e.message}`; } };
const live1 = (S, sport, g, bx, rec) => { onScreen(S, sport, g, bx, rec); let x = ''; try { x = txt(S.cbLiveHtml(g, rec)); } catch (e) { x = `threw ${e.message}`; } return x; };

// ── 1. men's: the team fouls of the half and the bonus they give (TENN 7: MORE in the 1-and-1; MORE 6: one from it) ──
{
  const S = fresh();
  const x = live1(S, 'ncaam', mGame(1, 3, 46, 12, 33), boxOf(FX.m1, 'ncaam', MDT), mRec());
  T('1. men\'s 1st half, 3:46 left: "Team fouls this half: MORE 6 (TENN shoots the 1-and-1 from the next) · TENN 7 (MORE shoots the 1-and-1 · two from the 10th)"', () => [x.includes('Team fouls this half: MORE 6 (TENN shoots the 1-and-1 from the next) · TENN 7 (MORE shoots the 1-and-1 · two from the 10th)'), x]);
  T('…no foul game in the 1st half (guard)', () => [!/Foul game/.test(x), x]);
  const S2 = fresh(); onScreen(S2, 'ncaam', mGame(1, 3, 46, 12, 33), boxOf(FX.m1, 'ncaam', MDT), mRec()); S2.cur.boxAt = Date.now() - 10 * 60e3;
  T('(guard) a box 10 minutes old says nothing', () => { const y = txt(S2.cbLiveHtml(S2.cur.game, mRec())); return [y === '', y]; });
  const S3 = fresh(); const ng = { ...mGame(1, 3, 46, 12, 33), sport: 'nba' };
  T('(guard) the NBA: nothing (its bonus is another group\'s)', () => { onScreen(S3, 'nba', ng, boxOf(FX.m1, 'nba', MDT), mRec({ sport: 'nba' })); const y = txt(S3.cbLiveHtml(ng, mRec({ sport: 'nba' }))); return [y === '', y]; });
  const S4 = fresh(); const og = { ...mGame(1, 3, 46, 12, 33), awayTeamId: 77, homeTeamId: 78 };
  T('(guard) another game\'s box: nothing', () => { onScreen(S4, 'ncaam', og, boxOf(FX.m1, 'ncaam', MDT), mRec()); return [S4.cbfNow(og, 'ncaam', S4.cur.liveBox) === null, null]; });
}

// ── 2. the 2nd half counts from the box at the half — and a tab that never saw it says nothing ──
{
  const S = fresh(), rec = mRec(), mh = boxOf(FX.mh, 'ncaam', MDT), m2 = boxOf(FX.m2, 'ncaam', MDT);
  const half = mGame(1, 0, 0, 16, 47, { periodName: 'Half' });
  live1(S, 'ncaam', half, mh, rec); // (the tab sees the box at the half)
  T('2. at the half: no row (a break — the count starts again)', () => { const y = txt(S.cbLiveHtml(half, rec)); return [y === '', y]; });
  const g2 = mGame(2, 16, 9, 22, 55); onScreen(S, 'ncaam', g2, m2, rec);
  let F = null; try { F = S.cbfNow(g2, 'ncaam', m2); } catch (e) { F = { err: e.message }; }
  T('…16:09 left in the 2nd half: TENN 1, MORE 0 this half (8 and 7 for the game, less the half\'s 7 and 7)', () => [F && F.per === 2 && F.by && F.by.get('2633') === 1 && F.by.get('2413') === 0, F && F.by ? [...F.by] : F]);
  T('…and no row yet: 16 minutes left, nobody near the 1-and-1', () => { const y = txt(S.cbLiveHtml(g2, rec)); return [y === '', y]; });
  const late = mGame(2, 5, 20, 40, 70), m2b = boxOf(FX.m2, 'ncaam', MDT, { 1: 2, 2: 2, 10: 2, 3: 2, 9: 1, 14: 2, 17: 1 }); onScreen(S, 'ncaam', late, m2b, rec);
  const x = txt(call(S, 'cbLiveHtml', late, rec));
  T('…9 TENN fouls this half: "TENN 9 (MORE shoots two from the next)" and MORE 4: "the 1-and-1 from the 7th"', () => [x.includes('Team fouls this half: MORE 4 (the 1-and-1 from the 7th) · TENN 9 (MORE shoots two from the next)'), x]);
  const m2c = boxOf(FX.m2, 'ncaam', MDT, { 1: 2, 2: 2, 10: 2, 3: 3, 9: 1, 14: 2, 17: 1 }); onScreen(S, 'ncaam', late, m2c, rec);
  T('…the 10th: "MORE shoots two"', () => { const y = txt(S.cbLiveHtml(late, rec)); return [y.includes('TENN 10 (MORE shoots two)'), y]; });
  const S2 = fresh(); onScreen(S2, 'ncaam', g2, boxOf(FX.m2, 'ncaam', MDT), rec);
  T('(guard) a tab that first sees the 2nd half past its start: no count (never the whole game\'s fouls passed off as the half\'s)', () => [S2.cbfNow(g2, 'ncaam', S2.cur.liveBox) === null && txt(S2.cbLiveHtml(g2, rec)) === '', null]);
  T('…a box counts for the half Real\'s clock was in when it landed: the half\'s 0:00 and the 2nd half\'s 20:00 for the 2nd (a break), its first 30 s too, 16:09 not', () => { const f = (p, mm, ss, x) => JSON.stringify(S.cbfAt(mGame(p, mm, ss, 0, 0, x), 'ncaam')); return [f(1, 0, 0, { periodName: 'Half' }) === '{"per":2,"q":0}' && f(2, 20, 0, { periodName: 'Half' }) === '{"per":2,"q":0}' && f(2, 19, 40) === '{"per":2,"q":1}' && f(2, 16, 9) === '{"per":2,"q":2}' && f(3, 4, 0) === '{"per":2,"q":2}' && f(1, 0, 0, { clockDecimal: '0.4' }) === '{"per":1,"q":2}', [f(1, 0, 0, { periodName: 'Half' }), f(2, 19, 40), f(1, 0, 0, { clockDecimal: '0.4' })]]; });
}

// ── 3. women's: the quarter's fouls and two shots from the 5th; the foul game at 0:29 ──
{
  const S = fresh(), cb = { v: 1, s: [{ ft: [72.5, 40] }, { ft: [70.1, 90] }], cf: null }, rec = wRec({ cb });
  live1(S, 'ncaaw', wGame(3, 0, 19, 46, 36, { clockDecimal: '19.9' }), boxOf(FX.w3, 'ncaaw', WDT), rec); // (the 3rd's last 19 s, its box's minutes already at 30:00)
  const brk = wGame(4, 10, 0, 47, 36); live1(S, 'ncaaw', brk, boxOf(FX.wq, 'ncaaw', WDT), rec); // (the tab sees the box before the 4th's tip)
  const g = wGame(4, 0, 29, 61, 54), x = live1(S, 'ncaaw', g, boxOf(FX.w4, 'ncaaw', WDT), rec);
  T('3. women\'s 4th, 0:29 left: "Team fouls this quarter: DUKE 5 (UCLA shoots two) · UCLA 4 (DUKE shoots two from the next)"', () => [x.includes('Team fouls this quarter: DUKE 5 (UCLA shoots two) · UCLA 4 (DUKE shoots two from the next)'), x]);
  const p = (8 + 20 * 0.725) / (14 + 20), want = (2 * p).toFixed(1);
  T(`4. the foul game: "UCLA down 7 with 0:29 left — each UCLA foul sends DUKE to the line for two: about ${want} points a trip at DUKE's free throws (8 of 14 tonight, 72.5% this season)"`, () => [x.includes(`Foul game: UCLA down 7 with 0:29 left — each UCLA foul sends DUKE to the line for two: about ${want} points a trip at DUKE's free throws (8 of 14 tonight, 72.5% this season)`), x]);
  T('(guard) never a price: no odds, line, edge or value words', () => [!!x && !/odds|price|edge|value|moneyline|\$/i.test(x), x]);
  T('…the 4th counted from the box Real\'s clock put at its start — never the 3rd\'s 0:19 box, whose minutes read 30:00 (UCLA 4, not 5)', () => [!/UCLA 5 /.test(x) && /UCLA 4 \(/.test(x), x]);
  const fin5 = wGame(4, 0, 5, 65, 56), y5 = live1(S, 'ncaaw', fin5, boxOf(FX.w4, 'ncaaw', WDT), rec);
  T('(guard) up 9 with 0:05 left: no foul game — three points a trip can\'t reach it (CBG_TRIP)', () => [!/Foul game/.test(y5) && /Team fouls this quarter/.test(y5), y5]);
  T('(guard) the women\'s words: "the bonus from the 5th" under 4, "shoots two" from the 5th', () => [S.cbfWords(3, 'ncaaw', 'UCLA') === 'the bonus from the 5th' && S.cbfWords(5, 'ncaaw', 'UCLA') === 'UCLA shoots two', [S.cbfWords(3, 'ncaaw', 'UCLA'), S.cbfWords(5, 'ncaaw', 'UCLA')]]);
  const up12 = wGame(4, 0, 29, 66, 54); onScreen(S, 'ncaaw', up12, boxOf(FX.w4, 'ncaaw', WDT), rec);
  T('(guard) up 12: no foul game (CBG_MAX 10)', () => { const y = txt(S.cbLiveHtml(up12, rec)); return [!/Foul game/.test(y) && /Team fouls this quarter/.test(y), y]; });
  const S2 = fresh(); const g2 = wGame(4, 0, 29, 61, 54), y2 = live1(S2, 'ncaaw', g2, boxOf(FX.w4, 'ncaaw', WDT), rec);
  T('(guard) a tab that never saw the 4th begin: the foul game says the free throws only, no count', () => [!/Team fouls/.test(y2) && y2.includes("Foul game: UCLA down 7 with 0:29 left · DUKE at the line: 8 of 14 tonight, 72.5% this season"), y2]);
}

// ── 4. men's foul game: the fouls a side has to give, then the 1-and-1's points a trip ──
{
  const S = fresh(), rec = mRec();
  live1(S, 'ncaam', mGame(1, 0, 0, 16, 47, { periodName: 'Half' }), boxOf(FX.mh, 'ncaam', MDT), rec);
  const g = mGame(2, 0, 50, 60, 66), x = live1(S, 'ncaam', g, boxOf(FX.m2, 'ncaam', MDT, { 7: 1, 12: 1, 19: 1 }), rec);
  T('5. men\'s, 0:50 left, MORE down 6 with 3 fouls this half: "MORE has 3 fouls to give before the 1-and-1 · TENN at the line: 9 of 10 tonight"', () => [x.includes('Foul game: MORE down 6 with 0:50 left — MORE has 3 fouls to give before the 1-and-1 · TENN at the line: 9 of 10 tonight'), x]);
  const y = live1(S, 'ncaam', g, boxOf(FX.m2, 'ncaam', MDT, { 7: 2, 12: 2, 19: 2, 20: 1 }), rec);
  const ft = (S.LG_HOOPS && S.LG_HOOPS.ncaam && S.LG_HOOPS.ncaam.ft) || 0.7, p = (9 + 20 * ft) / (10 + 20), want = (p + p * p).toFixed(1);
  T(`…7 fouls this half: "each MORE foul puts TENN on the line for the 1-and-1 (two from the 10th): about ${want} points a trip"`, () => [y.includes(`each MORE foul puts TENN on the line for the 1-and-1 (two from the 10th): about ${want} points a trip at TENN's free throws (9 of 10 tonight)`) && y.includes('MORE 7 (TENN shoots the 1-and-1 · two from the 10th)'), y]);
}

// ── 5. what a college reading keeps: MEM @ TEX as Real listed them before tonight ──
const MEM = 235, TEX = 251, CF = { [MEM]: 'AAC', [TEX]: 'SEC' };
const OPP = { GCU: [901, 'WAC'], BAY: [902, 'B12'], JKST: [903, 'SWAC'], DAY: [904, 'A10'], WAKE: [905, 'ACC'], PSU: [906, 'B10'], EVAN: [907, 'MVC'], LOU: [908, 'ACC'], VAN: [909, 'SEC'], VCU: [910, 'A10'], ISU: [911, 'B12'], MIA: [912, 'ACC'], SMC: [913, 'WCC'], GTWN: [914, 'BE'], USI: [915, 'OVC'], SUU: [916, 'WAC'], GRAM: [917, 'SWAC'], GWEB: [918, 'BSO'], CHIC: [919, 'SWAC'] };
const tm = (k, id) => ({ id, key: k, name: k, conference: id === MEM || id === TEX ? CF[id] : OPP[k][1] });
let gid = 1000;
/** A finished season-feed row: away @ home with their scores and the ranks at the time (Real's rows — never their lines). */
const fin = (ak, as, hk, hs, ar = null, hr = null) => { const aid = ak === 'MEM' ? MEM : ak === 'TEX' ? TEX : OPP[ak][0], hid = hk === 'MEM' ? MEM : hk === 'TEX' ? TEX : OPP[hk][0];
  return { id: ++gid, sport: 'ncaam', season: 2027, status: 'closed', isClosed: true, awayTeamId: aid, homeTeamId: hid, awayTeam: tm(ak, aid), homeTeam: tm(hk, hid), awayTeamScore: as, homeTeamScore: hs, awayTeamRank: ar, homeTeamRank: hr }; };
const MEM_ROWS = [fin('GCU', 84, 'MEM', 78), fin('MEM', 76, 'BAY', 90), fin('JKST', 57, 'MEM', 83), fin('MEM', 70, 'DAY', 78), fin('MEM', 88, 'WAKE', 85), fin('MEM', 83, 'PSU', 70), fin('EVAN', 62, 'MEM', 82), fin('LOU', 78, 'MEM', 98, 10), fin('MEM', 81, 'VAN', 105, null, 22), fin('VCU', 88, 'MEM', 89), fin('MEM', 80, 'ISU', 76, null, 18)];
const TEX_ROWS = [fin('MIA', 80, 'TEX', 85, 16, 3), fin('JKST', 41, 'TEX', 83), fin('TEX', 77, 'LOU', 64, 4, 7), fin('TEX', 76, 'SMC', 73), fin('GTWN', 83, 'TEX', 92), fin('USI', 61, 'TEX', 97), fin('SUU', 68, 'TEX', 92), fin('BAY', 72, 'TEX', 75), fin('GRAM', 62, 'TEX', 93), fin('GWEB', 50, 'TEX', 98), fin('CHIC', 59, 'TEX', 109)];
// Real's schedule (GAME FLOW's read): the score as Real labels it, the outcome, vs (at home) or @
const sch = list => list.map(([sc, o, v]) => ({ s: 2027, sc, o, v }));
const MEM_SCHED = sch([['80-76', 'W', '@'], ['89-88', 'W', 'vs'], ['81-105', 'L', '@'], ['98-78', 'W', 'vs'], ['82-62', 'W', 'vs'], ['83-70', 'W', '@'], ['88-85', 'W', '@'], ['70-78', 'L', '@'], ['83-57', 'W', 'vs'], ['76-90', 'L', '@'], ['78-84', 'L', 'vs']]);
const TEX_SCHED = sch([['109-59', 'W', 'vs'], ['98-50', 'W', 'vs'], ['93-62', 'W', 'vs'], ['75-72', 'W', 'vs'], ['92-68', 'W', 'vs'], ['97-61', 'W', 'vs'], ['92-83', 'W', 'vs'], ['76-73', 'W', '@'], ['77-64', 'W', '@'], ['83-41', 'W', 'vs'], ['85-80', 'W', 'vs']]);
// made-up minute-by-minute timelines (17 points, the half at the 9th): [away at the half, home at the half, away final, home final]
const tl = (a8, h8, a16, h16) => Array.from({ length: 17 }, (_, k) => (k <= 8 ? [Math.round((a8 * k) / 8), Math.round((h8 * k) / 8)] : [Math.round(a8 + ((a16 - a8) * (k - 8)) / 8), Math.round(h8 + ((h16 - h8) * (k - 8)) / 8)]));
const SUMS = {
  t1: { a: 919, h: TEX, tl: tl(20, 50, 60, 90), t: '2026-12-10T00:00:00Z' }, t2: { a: 918, h: TEX, tl: tl(18, 48, 52, 80), t: '2026-12-07T00:00:00Z' }, t3: { a: 917, h: TEX, tl: tl(25, 46, 60, 86), t: '2026-12-03T00:00:00Z' }, t4: { a: 912, h: TEX, tl: tl(40, 42, 80, 85), t: '2026-11-20T00:00:00Z' },
  m1: { a: MEM, h: 909, tl: tl(30, 48, 81, 105), t: '2026-12-09T00:00:00Z' }, m2: { a: MEM, h: 902, tl: tl(28, 45, 76, 90), t: '2026-11-25T00:00:00Z' }, m3: { a: MEM, h: 904, tl: tl(36, 38, 70, 78), t: '2026-11-28T00:00:00Z' },
};
// made-up game logs: TEX's two regulars (fewer minutes in its routs), MEM's one
const glog = (mins) => ({ playerBoxScores: mins.map(([m, a, h]) => ({ statValues: [{ label: 'min', value: m }], awayTeamScore: a, homeTeamScore: h })) });
const KEY = [{ id: 71, teamId: TEX, firstName: 'Ava', lastName: 'Stone' }, { id: 72, teamId: TEX, firstName: 'Bea', lastName: 'Lowe' }, { id: 73, teamId: MEM, firstName: 'Cal', lastName: 'Ward' }];
const FEEDS = [glog([[22, 59, 109], [24, 50, 98], [21, 62, 93], [35, 80, 85], [36, 72, 75], [34, 76, 73]]), glog([[20, 59, 109], [22, 50, 98], [32, 80, 85], [33, 72, 75], [30, 76, 73]]), glog([[34, 81, 105], [33, 76, 90], [35, 70, 78], [36, 88, 85]])];
const stats = (ft, ftr, ppg, oppg) => ({ season: 2027, games: 11, stats: [{ label: 'ppg', value: String(ppg), rank: 50 }, { label: 'oppg', value: String(oppg), rank: 60 }, { label: 'ft%', value: String(ft), rank: ftr }] });
const PRE = { id: 9201, sport: 'ncaam', season: 2027, status: 'scheduled', dateTime: '2026-12-18T01:00:00.000Z', awayTeamId: MEM, homeTeamId: TEX, awayTeam: { id: MEM, key: 'MEM', name: 'Tigers', conference: 'AAC' }, homeTeam: { id: TEX, key: 'TEX', name: 'Longhorns', conference: 'SEC' },
  awayTeamRank: null, homeTeamRank: 2, awayWins: 7, awayLosses: 4, homeWins: 11, homeLosses: 0 };
const dOf = (x = {}) => ({ game: PRE, teamIds: [MEM, TEX], teamFeeds: [{ games: MEM_ROWS, statsInfo: stats(71.9, 228, 81.8, 79.7) }, { games: TEX_ROWS, statsInfo: stats(68.0, 375, 91.5, 64.8) }], teamData: [], key: KEY, feeds: FEEDS,
  flow: { sched: { [MEM]: MEM_SCHED, [TEX]: TEX_SCHED }, perTeam: { [TEX]: ['t1', 't2', 't3', 't4'], [MEM]: ['m1', 'm2', 'm3'] }, sums: SUMS }, ...x });
const NM = { a: ['MEM', 'Tigers', 'Memphis'], h: ['TEX', 'Longhorns', 'Texas'] };
let CB = null, CONF = null;
// (a made-up season in which MEM is listed in the SEC: two rows of conference play)
const CONF_ROWS = (() => { const x = fin('MEM', 70, 'VAN', 75), y = fin('VAN', 60, 'MEM', 72); x.awayTeam = { ...x.awayTeam, conference: 'SEC' }; y.homeTeam = { ...y.homeTeam, conference: 'SEC' }; return [x, y]; })();
{
  const S = fresh();
  try { CB = S.cbKeep(dOf(), 'ncaam'); } catch (e) { CB = { err: e.message }; }
  const s = CB && CB.s ? CB.s : [{}, {}];
  T('6. cbKeep: ranks, conferences and records as Real had them (TEX #2 SEC 11-0, MEM AAC 7-4, no rank) — and no shared conference', () => [s[1].rk === 2 && !s[0].rk && s[1].cf === 'SEC' && s[0].cf === 'AAC' && String(s[1].wl) === '11,0' && String(s[0].wl) === '7,4' && CB.cf === null, CB]);
  T('…against ranked sides this season: MEM 2-1 (LOU W, VAN L, ISU W), TEX 2-0 (MIA, LOU, +9.0)', () => [String(s[0].vr) === '2,1,0' && String(s[1].vr) === '2,0,9', [s[0].vr, s[1].vr]]);
  T('…home court: MEM 3-3 away from home (−4.3), TEX 9-0 at home (+27.6)', () => [String(s[0].hm) === '3,3,-4.3' && String(s[1].hm) === '9,0,27.6', [s[0].hm, s[1].hm]]);
  T('…its halves after a 15+ lead or deficit at the break: TEX up 15+ 3 times (+27.0 at the half, the 2nd half +1.0, 73.7 points), MEM down 15+ twice (−17.5, then −1.5, 100.5) — a 2-point half (t4, m3) left out', () => [s[1].rt && String(s[1].rt.up) === '3,27,1,73.7' && !s[1].rt.dn && s[0].rt && String(s[0].rt.dn) === '2,-17.5,-1.5,100.5' && !s[0].rt.up, [s[1].rt, s[0].rt]]);
  T('…its regulars\' minutes in games decided by 15+: Ava Stone 22.3 of 28.7 (3 such games)', () => [Array.isArray(s[1].bn) && s[1].bn[0][0] === 'Ava Stone' && s[1].bn[0][1] === 22.3 && s[1].bn[0][2] === 28.7 && s[1].bn[0][3] === 3 && s[1].bn[1][0] === 'Bea Lowe', s[1].bn]);
  T('…free throws on Real\'s page: MEM 71.9% (#228), TEX 68.0% (#375); a whole schedule: not thin', () => [String(s[0].ft) === '71.9,228' && String(s[1].ft) === '68,375' && !s[0].th && !s[1].th, [s[0].ft, s[1].ft, s[0].th]]);
  T('(guard) another sport keeps nothing', () => [S.cbKeep({ ...dOf(), game: { ...PRE, sport: 'nba' } }, 'nba') === null, null]);
  const thin = call(S, 'cbKeep', dOf({ flow: { ...dOf().flow, sched: { [MEM]: MEM_SCHED.slice(0, 3), [TEX]: TEX_SCHED } } }), 'ncaam');
  T('…a side Real lists 3 of 11 games of: kept as thin [3, 11, 81.8, 79.7]', () => [thin && String(thin.s[0].th) === '3,11,81.8,79.7', thin && thin.s[0].th]);
  CONF = call(S, 'cbKeep', dOf({ game: { ...PRE, awayTeam: { ...PRE.awayTeam, conference: 'SEC' } }, teamFeeds: [{ games: [...MEM_ROWS, ...CONF_ROWS], statsInfo: stats(71.9, 228, 81.8, 79.7) }, { games: TEX_ROWS, statsInfo: stats(68.0, 375, 91.5, 64.8) }] }), 'ncaam');
  T('…a conference game keeps its conference and the record in conference play — the rows whose two sides Real lists in one conference (MEM 1-1, +3.5)', () => [CONF && CONF.cf === 'SEC' && String(CONF.s[0].cr) === '1,1,3.5' && !CONF.s[1].cr, CONF && [CONF.cf, CONF.s[0].cr, CONF.s[1].cr]]);
}

// ── 6. under the tiles: before the game, at the half, at the final ──
{
  const S = fresh();
  const r = { at: Date.now() - 3600e3, kind: 'pre', sport: 'ncaam', label: 'MEM @ TEX', names: NM, cb: CB, pred: { winner: { team: 'TEX', projected_score: 'MEM 68 - TEX 84' }, projected_points: { away: 68.5, home: 84 } } };
  Object.assign(S.cur, { game: PRE, sport: 'ncaam', key: 'ncaam:9201', gameId: 9201, preds: { pre: r } });
  let x = ''; try { x = txt(S.cbHtml(r)); } catch (e) { x = `threw ${e.message}`; }
  T('7. the résumé: "MEM 7-4 (AAC) @ #2 TEX 11-0 (SEC) · non-conference · vs ranked sides this season: MEM 2-1 (0.0), TEX 2-0 (+9.0)"', () => [x.includes('MEM 7-4 (AAC) @ #2 TEX 11-0 (SEC) · non-conference · vs ranked sides this season: MEM 2-1 (0.0), TEX 2-0 (+9.0)'), x]);
  T('8. home court: "Home court this season: MEM 3-3 (−4.3) away from home · TEX 9-0 (+27.6) at home"', () => [x.includes('Home court this season: MEM 3-3 (−4.3) away from home · TEX 9-0 (+27.6) at home'), x]);
  T('9. a projected rout (TEX by 15.5): "in TEX\'s 3 games up 15+ at the half the 2nd half went TEX +1.0, 73.7 points in it (1st halves +27.0) · MEM\'s 2 down 15+ at the half: the 2nd half MEM −1.5, 100.5 points"', () => [x.includes("A projected rout — the reading: TEX by 15.5: in TEX's 3 games up 15+ at the half the 2nd half went TEX +1.0, 73.7 points in it (1st halves +27.0) · MEM's 2 down 15+ at the half: the 2nd half MEM −1.5, 100.5 points"), x]);
  T('10. the rout\'s starters: "Minutes in games decided by 15+, of his usual: Ava Stone (TEX) 22 of 29 · Bea Lowe (TEX) 21 of 27"', () => [x.includes('Minutes in games decided by 15+, of his usual: Ava Stone (TEX) 22 of 29 · Bea Lowe (TEX) 21 of 27'), x]);
  T('(guard) never a price or a line: no odds, spread or value words', () => [!!x && !/odds|spread|price|value|moneyline|cover/i.test(x), x]);
  const close = { ...r, pred: { ...r.pred, projected_points: { away: 74, home: 80 } } };
  T('(guard) a 6-point game: no rout, no bench line', () => { const y = txt(S.cbHtml(close)); return [!!y && !/rout|decided by 15/.test(y), y]; });
  const ty = call(S, 'cbKeep', dOf({ flow: { ...dOf().flow, sched: { [MEM]: MEM_SCHED.slice(0, 3), [TEX]: TEX_SCHED } } }), 'ncaam'), rt = { ...r, cb: ty };
  const yt = txt(call(S, 'cbHtml', rt));
  // (1.69.0 h1: the old words ended "…: keep its lines' ranges wide." — the briefing's advice to Claude, on the user's tile; the watch of DSU @
  //  WIS took it for a defect, so the note now says it for the user)
  T('11. a thin schedule: "⚠ Real lists only 3 of MEM\'s 11 games this season, so the reading\'s numbers for MEM are thin — they stand on those 3 (its season on Real: 81.8 scored, 79.7 allowed a game)."', () => [yt.includes("⚠ Real lists only 3 of MEM's 11 games this season, so the reading's numbers for MEM are thin — they stand on those 3 (its season on Real: 81.8 scored, 79.7 allowed a game).") && !/ranges wide/.test(yt), yt]);
  const yc = txt(call(S, 'cbHtml', { ...r, cb: CONF }));
  T('…a conference game: "a conference game (SEC) — SEC play this season: MEM 1-1 (+3.5), TEX 0-0"', () => [yc.includes('· a conference game (SEC) — SEC play this season: MEM 1-1 (+3.5), TEX 0-0') && !/non-conference/.test(yc), yc]);
  const half = { ...PRE, status: 'inprogress', period: 1, periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 30, homeTeamScore: 55 };
  S.cur.game = half;
  const h = txt(call(S, 'cbHtml', r));
  T('12. at the half, TEX up 25: "TEX up 25 at the half: in TEX\'s 3 games up 15+ at the half the 2nd half went TEX +1.0, 73.7 points in it …" — and the pre-game lines gone', () => [h.startsWith("TEX up 25 at the half: in TEX's 3 games up 15+ at the half the 2nd half went TEX +1.0, 73.7 points in it") && !/Home court|vs ranked|Minutes in games/.test(h), h]);
  S.cur.game = { ...half, period: 1, periodName: '1st', timeRemainingMinutes: 6, timeRemainingSeconds: 0 };
  T('(guard) the 1st half, up 25: no rout line yet (at or past the half only)', () => { const y = txt(S.cbHtml(r)); return [y === '', y]; });
  S.cur.game = { ...half, status: 'closed', isClosed: true, period: 2, periodName: 'Final' };
  T('(guard) at the final: nothing', () => { const y = txt(S.cbHtml(r)); return [y === '', y]; });
  S.cur.game = PRE;
  T('(guard) a reading with no college box (an older reading) or of another sport: nothing', () => [S.cbHtml({ ...r, cb: undefined }) === '' && S.cbHtml({ ...r, sport: 'nba' }) === '', null]);
}

// ── 7. wiring: kept at the save, drawn under the tiles and on the LIVE line ──
{
  const at = SRC.indexOf('if (mk) out.mk = mk;'), next = at >= 0 ? SRC.slice(at, SRC.indexOf('\n', SRC.indexOf('\n', at) + 1)) : '';
  T('13. the saved reading keeps cbKeep(data, sport) as `cb`, beside the model\'s inputs (`mk`)', () => [/const cb = cbKeep\(data, sport\); if \(cb\) out\.cb = cb;/.test(next), next.slice(0, 200)]);
  T('…and each college box is noted as it lands (readLiveBox0) with the game as it stood then, so a break\'s box starts the next half\'s count', () => { const i = SRC.indexOf('async function readLiveBox0('), j = SRC.indexOf('\n  }\n', i); return [i > 0 && /cbfRead\(st\.playerBoxScores, cur\.game\)/.test(SRC.slice(i, j)), null]; });
  T('…predHtml0 draws cbHtml(r) under the tiles and cbLiveHtml on the LIVE line', () => [/<div class="headline">\$\{tiles\}<\/div>\$\{cbHtml\(r\)\}/.test(SRC) && /\+ cbLiveHtml\(g0, /.test(SRC), null]);
  const S = fresh(['predHtml']);
  const r = { at: Date.now() - 3600e3, ver: 'test', kind: 'pre', sport: 'ncaam', label: 'MEM @ TEX', names: NM, cb: CB, frac: 1, fracRaw: 1, bar: 60, live: null,
    pred: { summary: 's', winner: { team: 'TEX', win_probability: 88, projected_score: 'MEM 68 - TEX 84' }, projected_points: { away: 68.5, home: 84 }, team_picks: [], player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] } };
  Object.assign(S.cur, { game: PRE, sport: 'ncaam', key: 'ncaam:9201', gameId: 9201, data: r, preds: { pre: r, live: null, half: null, live2: null }, phase: 'done' });
  let ph = ''; try { ph = txt(S.predHtml()); } catch (e) { ph = `threw ${e.message}`; }
  T('…the panel shows it: "Home court this season" in the drawn reading', () => [/Home court this season: MEM 3-3/.test(ph), ph.slice(0, 400)]);
}

done();
