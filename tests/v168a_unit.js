// 1.68.0 (a) — the NBA group (the user chose the watches' ideas, Dec 17 2026: "I like 1, 2, 3, 4 … see if u can do the leftover ideas").
// Shapes are Real's (as 1.67.0 (c)'s tests have them); the teams, players and numbers are made up:
//   1. the last two minutes by who has the ball (bp*): Real's possession, fresh, moves each side's rest in liveBase — the game on screen
//      now only, never a reading's moment, the drift trigger's or the live-chance check's price — and the Winner tile says it;
//   2. late news for a rotation player the reading didn't project (lnDiff's 'rot', lnLift), and "missed his last 2 — listed active"
//      (mgKeep / mgTagHtml);
//   3. a hot or cold start on a prop card (hsKeep / hsHtml);
//   4. his share of his side's clutch shots, in clutch time (ctKeep / ctHtml);
//   5. "On the floor" under the Spread tile (flrHtml);
//   6. a side's scoring drought beside the run line (dgSee / dgOf / dgHtml);
//   and 1.67.0 (c)'s sh / sv / rn saved with the reading (they were put on recNow alone).
//   node tests/v168a_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.67.0; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
// (1.70.0 (a): the foul game moves the rests of every close game's last minutes too — these checks are bp's on its own, so it is left out
//  here, its own term and how it meets bp in tests/v170a_unit.js; a copy without it is run as it is)
const SRC_BP = SRC.replace('if (FOULG[sport] && fgOk && ', 'if (false && FOULG[sport] && fgOk && ');
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, src: SRC_BP });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

// ── the made-up game: AWY @ HOM, NBA ──
const GID = 24911, A = 30, H = 18, NM = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, DT = new Date(Date.now() - 2.2 * 3600e3).toISOString();
const game = (per, mm, ss, a, h, x = {}) => ({ id: GID, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H,
  awayTeam: { id: A, key: 'AWY', name: 'Aways' }, homeTeam: { id: H, key: 'HOM', name: 'Homes' }, period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h,
  homeInBonus: false, awayInBonus: false, awayTimeoutsLeft: 2, homeTimeoutsLeft: 1, display: { isClutchTime: false }, ...x });
const STAMP = Date.parse('2026-12-17T02:10:00.000Z');
const sv = (min, pf, fg, t3, ft, pts) => [{ type: 8, label: 'min', value: min }, { label: 'pts', value: pts }, { label: 'reb', value: 3 }, { label: 'ast', value: 2 }, { label: 'fg', value: fg }, { label: '3fg', value: t3 }, { label: 'fts', value: ft }, { label: 'to', value: 1 }, { label: 'pf', value: pf }];
const row = (id, tid, nm, secs, on, pf, st, fg = '3/7', t3 = '1/3', ft = '1/2', pts = 8, x = {}) => ({ id: 9000 + id, sport: 'nba', season: 2027, playerId: id, teamId: tid, position: 'G', started: st ? 1 : 0, minutes: Math.floor(secs / 60), seconds: secs % 60,
  onCourtAt: new Date(on ? STAMP : STAMP - 400000).toISOString(), gameStatus: 'inprogress', dateTime: DT, didNotPlay: false, statValues: sv(Math.round(secs / 60), pf, fg, t3, ft, pts),
  player: { id, sport: 'nba', teamId: tid, firstName: nm.split(' ')[0], lastName: nm.split(' ')[1], displayName: `${nm[0]}. ${nm.split(' ')[1]}` }, team: { id: tid, key: tid === H ? 'HOM' : 'AWY' }, ...x });
const HOM_P = [[1, 'Kai Starr'], [2, 'Lou Moss'], [3, 'Ari Reyes'], [4, 'Bo Lund'], [5, 'Cy Hart'], [6, 'Dex Vale'], [7, 'Eli Cole'], [8, 'Fin Ross']];
const AWY_P = [[11, 'Ike Knox'], [12, 'Jon Webb'], [13, 'Kit Lam'], [14, 'Lev Ng'], [15, 'Max Ott'], [16, 'Ned Pratt'], [17, 'Oz Quin'], [18, 'Pat Rudd']];
const box = (kaiFg = '3/7', kai3 = '1/3') => [...HOM_P.map((p, i) => row(p[0], H, p[1], [16, 15, 15, 14, 14, 11, 10, 10][i] * 60, [0, 2, 3, 4, 5].includes(i), [3, 5, 1, 0, 2, 1, 4, 0][i], i < 5, i === 0 ? kaiFg : '3/7', i === 0 ? kai3 : '1/3')),
  ...AWY_P.map((p, i) => row(p[0], A, p[1], [16, 15, 15, 14, 14, 11, 10, 10][i] * 60, [0, 1, 2, 3, 4].includes(i), [2, 1, 1, 0, 1, 1, 0, 1][i], i < 5))];
const TEAMBOX = (aw, hm) => [{ teamId: A, sport: 'nba', statValues: Object.entries(aw).map(([label, value]) => ({ label, value })), team: { id: A, key: 'AWY' } }, { teamId: H, sport: 'nba', statValues: Object.entries(hm).map(([label, value]) => ({ label, value })), team: { id: H, key: 'HOM' } }];
const PP = (player, market, pick, line, c = 70) => ({ player, market, pick, line, confidence: c, projection: line + 2, range_low: line - 8, range_high: line + 8, reason: 'r' });
const rec0 = (x = {}) => ({ at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'AWY @ HOM', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'HOM', win_probability: 55, projected_score: 'AWY 112 - HOM 114' }, projected_points: { away: 112, home: 114 },
    team_picks: [{ market: 'Moneyline', pick: 'HOM', team: 'HOM', counts: 'score', confidence: 55, reason: 'r', against: 'a' }],
    player_props: [PP('Kai Starr', 'Points', 'over', 21.5), PP('Kai Starr', 'Made Threes', 'over', 2.5), PP('Kai Starr', 'Rebounds', 'over', 5.5)],
    player_projections: [{ player: 'Kai Starr', team: 'HOM', stats: [{ stat: 'MIN', value: '34' }] }, { player: 'Eli Cole', team: 'HOM', stats: [{ stat: 'MIN', value: '20' }] }, { player: 'Fin Ross', team: 'HOM', stats: [{ stat: 'MIN', value: '14' }] },
      { player: 'Bo Lund', team: 'HOM', stats: [{ stat: 'MIN', value: '30' }] }, { player: 'Ike Knox', team: 'AWY', stats: [{ stat: 'MIN', value: '33' }] }], poll_picks: [],
    period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }, ...x });
const NAMES = ['cur', 'view', 'settings', 'liveBase', 'trackPick', 'nhlQuiet', 'lgsSee', 'lgsMem', 'pickGame', 'clockSig', 'STOP_FIELDS', 'pageAgent', 'storeGame', 'bpCut', 'bpFresh', 'bpTileHtml', 'bpPush', 'bpSee',
  'predHtml', 'tagBets', 'lnSnap', 'lnDiff', 'lnNote', 'mgKeep', 'mgTagHtml', 'hsKeep', 'hsHtml', 'ctKeep', 'ctHtml', 'trackHtml', 'flrHtml', 'ladSpread', 'dgSee', 'dgHtml', 'frSee', 'slimOld', 'readLiveBox0', 'bpMem', 'bpFac', 'LIVE_P_MAX'];
const S = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } });
const F = n => (typeof S[n] === 'function' ? S[n] : () => null);
const fresh = (X = S) => { try { X.bpMem.clear(); } catch { /* a build without it */ } }; // (each spot its own game state: no sighting before it)
const setGame = (g, x = {}) => { Object.assign(S.cur, { sport: 'nba', key: `nba:${GID}`, gameId: GID, watch: { sport: 'nba', id: GID }, game: g, gameAt: Date.now(), liveBox: box(), boxAt: Date.now(), livePeriods: [], liveTeamBox: TEAMBOX({ fg: '30/70' }, { fg: '31/69' }), phase: 'done', ...x }); };

// ── 1. the last two minutes by who has the ball ───────────────────────────────────────────────────────────────────────────────
{
  const rec = rec0(); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec; F('tagBets')(rec.pred, NM, 'nba');
  const ML = { market: 'Moneyline', pick: 'HOM', team: 'HOM', counts: 'score' };
  const g = game(4, 0, 23, 101, 102); setGame(g);
  const lb0 = S.liveBase(rec, S.cur.game, { noEn: true });
  T('1. (guard) no possession seen: nothing moves (the rests as the drift trigger prices them)', () => { const b = S.liveBase(rec, S.cur.game, {}); return [b && lb0 && Math.abs(b.ra - lb0.ra) < 1e-9 && Math.abs(b.rh - lb0.rh) < 1e-9 && !(b.cs && b.cs.bp), b && { ra: b.ra, rh: b.rh }]; });
  fresh(); F('lgsSee')({ ...g, possessionTeamId: H }); // (a /light read of the game on screen: HOM's ball)
  const b1 = S.liveBase(rec, S.cur.game, {});
  T('…Real\'s /light says HOM has the ball at 0:23 up 1: HOM\'s rest up, AWY\'s down, the total kept (liveBase\'s cs.bp)', () => [b1 && b1.cs && b1.cs.bp && b1.cs.bp.side === 'h' && b1.rh > lb0.rh * 1.05 && b1.ra < lb0.ra * 0.95 && Math.abs(b1.ra + b1.rh - lb0.ra - lb0.rh) < 0.02 * (lb0.ra + lb0.rh) && b1.cs.ch === true, b1 && { ra: b1.ra, rh: b1.rh, ra0: lb0.ra, rh0: lb0.rh, bp: b1.cs && b1.cs.bp }]);
  const p1 = S.trackPick(ML, false, rec, S.cur.game, S.cur.liveBox), p0 = S.trackPick(ML, false, rec, S.cur.game, S.cur.liveBox, { noEn: true }), pc = S.trackPick(ML, false, rec, S.cur.game, S.cur.liveBox, { noCs: true });
  T('…HOM\'s chance up with the ball; the line marked en (the drift trigger prices it without) and csm (the live-chance check too)', () => [p1 && p0 && p1.p > p0.p + 0.02 && p1.en === true && p1.csm === true && pc && Math.abs(pc.p - p0.p) < 1e-9, p1 && p0 && { with: p1.p, without: p0.p, noCs: pc && pc.p, en: p1.en, csm: p1.csm }]);
  T('…never at a reading\'s moment: noNote, nhlQuiet', () => { const a = S.liveBase(rec, S.cur.game, { noNote: true }), q = S.nhlQuiet(() => S.liveBase(rec, S.cur.game, {})); return [b1 && b1.cs && b1.cs.bp && a && q && Math.abs(a.rh - lb0.rh) < 1e-9 && Math.abs(q.rh - lb0.rh) < 1e-9, a && q && { a: a.rh, q: q.rh, rh0: lb0.rh }]; });
  T('(guard) …never a game other than the one on screen at the panel\'s moment of it (a made-up game, a clock 40 s off)', () => { const m = S.liveBase(rec, { ...S.cur.game, madeUp: true }, {}), o = S.liveBase(rec, { ...S.cur.game, timeRemainingSeconds: 63, timeRemainingMinutes: 0 }, {}); return [m && !(m.cs && m.cs.bp) && o && !(o.cs && o.cs.bp), { m: m && m.cs, o: o && o.cs }]; });
  setGame({ ...g, timeRemainingSeconds: 17 }); // (six seconds of clock since the read)
  const b6 = S.liveBase(rec, S.cur.game, {}); setGame({ ...g, timeRemainingSeconds: 7 }); const b16 = S.liveBase(rec, S.cur.game, {}); // (sixteen)
  setGame({ ...g, timeRemainingSeconds: 22 }); fresh(); F('lgsSee')({ ...g, timeRemainingSeconds: 50, possessionTeamId: H }); const b28 = S.liveBase(rec, S.cur.game, {}); // (seen at 0:50, 28 s of clock since)
  T('…it fades as the clock runs with the same ball: whole at 6 s, part at 16 s, gone by 24 s (a trip is about 14 s, the shot clock 24)', () => [b6 && b6.cs && b6.cs.bp && b6.cs.bp.w === 1 && b16 && b16.cs && b16.cs.bp && b16.cs.bp.w > 0 && b16.cs.bp.w < 1 && b28 && !(b28.cs && b28.cs.bp), { w6: b6 && b6.cs && b6.cs.bp && b6.cs.bp.w, w16: b16 && b16.cs && b16.cs.bp && b16.cs.bp.w, at28: b28 && b28.cs }]);
  setGame(g); fresh(); F('lgsSee')({ ...g, possessionTeamId: H });
  setGame({ ...g, homeTeamScore: 104 }); // (a score since)
  T('(guard) …stale after a score', () => { const b = S.liveBase(rec, S.cur.game, {}); return [b && !(b.cs && b.cs.bp), b && b.cs]; });
  setGame(g); fresh(); F('bpSee')({ ...g, possessionTeamId: H }, Date.now() - 160000);
  T('(guard) …stale after 150 s of wall time from the last sighting (nothing new from Real)', () => { const b = S.liveBase(rec, S.cur.game, {}); return [b && !(b.cs && b.cs.bp), b && b.cs]; });
  setGame(g); fresh(); F('lgsSee')({ ...g, possessionTeamId: H });
  F('lgsSee')({ ...g, possessionTeamId: null });
  T('(guard) …a null possession (a dead ball) is unknown: nothing moves', () => { const b = S.liveBase(rec, S.cur.game, {}); return [b && !(b.cs && b.cs.bp), b && b.cs]; });
  setGame(game(4, 3, 0, 101, 102)); fresh(); F('lgsSee')({ ...game(4, 3, 0, 101, 102), possessionTeamId: H });
  T('(guard) …only in the last 2:00 (3:00 left: nothing)', () => { const b = S.liveBase(rec, S.cur.game, {}); return [b && !(b.cs && b.cs.bp), b && b.cs]; });
  setGame(game(4, 0, 23, 101, 109)); fresh(); F('lgsSee')({ ...game(4, 0, 23, 101, 109), possessionTeamId: H });
  T('(guard) …only in a close game (8 up: nothing)', () => { const b = S.liveBase(rec, S.cur.game, {}); return [b && !(b.cs && b.cs.bp), b && b.cs]; });
  setGame(game(5, 0, 30, 110, 110)); fresh(); F('lgsSee')({ ...game(5, 0, 30, 110, 110), possessionTeamId: A });
  T('…an overtime\'s last two minutes too (AWY\'s ball, level)', () => { const b = S.liveBase(rec, S.cur.game, {}); return [b && b.cs && b.cs.bp && b.cs.bp.side === 'a' && b.ra > b.rh, b && { ra: b.ra, rh: b.rh, bp: b.cs && b.cs.bp }]; });
  // the foul game: HOM up 1, its ball, in the bonus, 0:20 — fouled: two free throws
  const gB = game(4, 0, 20, 101, 102, { homeInBonus: true }); setGame(gB); fresh(); F('lgsSee')({ ...gB, possessionTeamId: H });
  const bf = S.liveBase(rec, S.cur.game, {}), gN = game(4, 0, 20, 101, 102); setGame(gN); fresh(); F('lgsSee')({ ...gN, possessionTeamId: H }); const bn = S.liveBase(rec, S.cur.game, {});
  T('…ahead and in the bonus with the ball in the last 40 s: fouled — two free throws for its trip, the other side\'s trip back after them: more points to come than with no bonus', () => [bf && bn && bf.cs && bf.cs.bp && bf.cs.bp.foul === true && bn.cs && bn.cs.bp && !bn.cs.bp.foul && bf.cs.bp.fx > bn.cs.bp.fx && bf.cs.bp.fy > bn.cs.bp.fy && bf.ra + bf.rh > bn.ra + bn.rh, { foul: bf && bf.cs && bf.cs.bp, none: bn && bn.cs && bn.cs.bp }]);
  // the store: Real's possession counts once its field has been seen to change in this game
  const S2 = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } }), r2 = rec0(); S2.cur.preds = { pre: r2, live: null, half: null, live2: null }; S2.cur.data = r2;
  const g2 = (ss, poss) => ({ ...game(4, 0, ss, 101, 102), possessionTeamId: poss });
  Object.assign(S2.cur, { sport: 'nba', key: `nba:${GID}`, gameId: GID, watch: { sport: 'nba', id: GID }, game: game(4, 0, 25, 101, 102), gameAt: Date.now(), liveBox: box(), boxAt: Date.now(), phase: 'done' });
  const t0 = Date.now();
  T('…pickGame carries it under its own name (pushPoss — never football\'s possessionTeamId), never as a clock sighting; the listener in the page sends it too', () => { const o = S2.pickGame(g2(23, H)), pa = Function.prototype.toString.call(S2.pageAgent); return [o.pushPoss === H && !('possessionTeamId' in o) && S2.clockSig(o) === S2.clockSig({ ...o, pushPoss: A }) && /o\.pushPoss = v/.test(pa), o]; });
  S2.storeGame(S2.pickGame(g2(25, H)), t0 - 2000); // (the store's first look: HOM's ball — a field that may never move)
  S2.storeGame(S2.pickGame(g2(24, H)), t0 - 1000);
  T('(guard) …a store field never seen to move is no news', () => { const b = S2.liveBase(r2, S2.cur.game, {}); return [b && !(b.cs && b.cs.bp), b && b.cs]; });
  S2.storeGame(S2.pickGame(g2(24, A)), t0); // (a push that moves only who has the ball: AWY's)
  T('…once it moves, the store\'s possession counts (AWY\'s ball, at once)', () => { const b = S2.liveBase(r2, S2.cur.game, {}); return [b && b.cs && b.cs.bp && b.cs.bp.side === 'a' && b.cs.bp.src === 'store', b && b.cs]; });
  T('(source) every /light read the panel takes is heard (lgsSee), and storeGame hands each push to bpPush', () => [/const lgsSee = \(g, noDisp = false\) => \{ bpSee\(g\);/.test(SRC) && /storeSeen\.last = sig; storeSeen\.clk = csig;\n\s*bpPush\(o, first, at\);/.test(SRC), 'source']);
  // the Winner tile
  const gT = game(4, 0, 23, 101, 102); setGame(gT); fresh(); F('lgsSee')({ ...gT, possessionTeamId: H }); S.view.tab = 'team';
  T('…the Winner tile: "HOM ball · up 1 · 0:23 — HOM N% (with AWY\'s ball: M%)", N above M', () => { const h = txt(S.predHtml()), m = /HOM ball · up 1 · 0:23 — HOM (\d+)% \(with AWY's ball: (\d+)%\)/.exec(h); return [!!m && +m[1] > +m[2], m ? m[0] : h.slice(0, 600)]; });
  setGame(game(4, 0, 23, 101, 102)); F('lgsSee')({ ...gT, possessionTeamId: null });
  T('(guard) …and nothing on the tile when the ball isn\'t known', () => { const h = txt(S.predHtml()); return [!/ ball · /.test(h), h.slice(0, 200)]; });
}

// ── 1. its review (each check below fails on 8abddca) ─────────────────────────────────────────────────────────────────────────────
{
  const rec = rec0(); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec; F('tagBets')(rec.pred, NM, 'nba');
  const ML = { market: 'Moneyline', pick: 'HOM', team: 'HOM', counts: 'score' }, CAP = S.LIVE_P_MAX || 0.994, LG = { pace: 99.5, rtg: 115, ft: 0.78 };
  const spot = (s, a, h, poss, x = {}) => { const g = game(4, Math.floor(s / 60), s % 60, a, h, x); setGame(g); fresh(); F('lgsSee')({ ...g, possessionTeamId: poss });
    const b = S.liveBase(rec, S.cur.game, {}), p = S.trackPick(ML, false, rec, S.cur.game, S.cur.liveBox), p0 = S.trackPick(ML, false, rec, S.cur.game, S.cur.liveBox, { noEn: true });
    return { p: p && p.p, p0: p0 && p0.p, bp: b && b.cs && b.cs.bp }; };
  const x13 = spot(13, 101, 102, H), x10 = spot(10, 102, 101, A);
  T('Its review 1: HOM up 1 with the ball at 0:13 — moved, under 95% and not at the cap (89.5% without the move; it went to the cap)', () => [x13.bp && x13.p > x13.p0 && x13.p < 0.95 && x13.p < CAP, { with: x13.p, without: x13.p0, bp: x13.bp }]);
  T('…HOM down 1 with AWY\'s ball at 0:10 — over 3% (8% without), and HOM, without the ball under one trip left, keeps some of its rest (fh > 0.2, not 0)', () => [x10.bp && x10.p > 0.03 && x10.bp.fh > 0.2, { with: x10.p, without: x10.p0, fh: x10.bp && x10.bp.fh }]);
  const grid = []; for (const s of [118, 90, 60, 45, 30, 20, 14, 10, 6, 3]) for (const [a, h, poss, x] of [[101, 101, H, {}], [101, 102, H, {}], [101, 102, A, {}], [102, 101, A, {}], [102, 101, H, {}], [103, 101, A, {}], [101, 102, H, { homeInBonus: true }]]) { const r = spot(s, a, h, poss, x); grid.push({ s, a, h, poss, d: r.p - r.p0, p: r.p, p0: r.p0, on: !!r.bp }); }
  const worst = grid.reduce((m, r) => (Math.abs(r.d) > Math.abs(m.d) ? r : m), grid[0]), capped = grid.filter(r => r.p0 < 0.95 && r.p >= CAP - 1e-9);
  T('…every spot of the last two minutes (level, up or down 1 or 2, either ball, the foul game): the chance with the move within 8.5 points of the chance without it, and never at the cap where the line without it is under 95%', () => [grid.every(r => Number.isFinite(r.d)) && grid.filter(r => r.on).length >= 50 && Math.abs(worst.d) <= 0.085 && !capped.length, { worst, capped: capped.length, on: grid.filter(r => r.on).length }]);
  T('…smooth in the clock (bpFac): the side with the ball\'s share rises as the clock runs and the other side\'s falls, both in 0–2, with no step at a trip left — no sawtooth as the trips go by', () => {
    if (typeof S.bpFac !== 'function') return [false, 'no bpFac'];
    let ok = true, prev = null, step = 0; for (let t = 800; t >= 2; t--) { const T0 = t / 100; for (const fl of [false]) { const f = S.bpFac(T0, fl, LG); if (!(f.fx >= 1 && f.fx <= 2 && f.fy >= 0 && f.fy <= 1)) ok = false; if (prev) { if (f.fx < prev.fx - 1e-12 || f.fy > prev.fy + 1e-12) ok = false; step = Math.max(step, Math.abs(f.fx - prev.fx)); } prev = f; } }
    return [ok && step < 0.02, { ok, step }]; });
  { const seq = []; let on = 0; for (let s = 118; s >= 4; s -= 3) { const r = spot(s, 101, 102, H); seq.push(r.p - r.p0); if (r.bp) on++; }
    const st = Math.max(...seq.slice(1).map((v, i) => Math.abs(v - seq[i])));
    T('…and through the tracker: HOM up 1 keeping the ball from 1:58 to 0:04 (each moment a fresh sighting), the move\'s size in the chance changes by under 2 points a 3-second step', () => [seq.every(Number.isFinite) && on >= 30 && st < 0.02, { step: st, on, d: seq.map(v => +(v * 100).toFixed(1)) }]); }
  T('…the foul game gives the fouling side its trip back after the free throws (bpFac: 0.8 of a trip at least)', () => { if (typeof S.bpFac !== 'function') return [false, 'no bpFac']; const a = S.bpFac(1.38, true, LG), b = S.bpFac(0.5, true, LG), n = S.bpFac(1.38, false, LG); return [a.O >= 0.8 - 1e-9 && b.O >= 0.4 - 1e-9 && a.H > n.H && a.O > n.O, { a, b, n }]; });
  // 2. /light alone: no flicker
  { fresh(); const seq = [], on = [], T0 = Date.now() - 60000;
    for (let i = 0; i <= 27; i++) { const s = 100 - i, g = game(4, Math.floor(s / 60), s % 60, 101, 102); setGame(g, { gameAt: T0 + i * 1000 }); if (i % 9 === 0) F('bpSee')({ ...g, possessionTeamId: H });
      const p = S.trackPick(ML, false, rec, S.cur.game, S.cur.liveBox), b = S.liveBase(rec, S.cur.game, {}); seq.push(p && p.p); on.push(!!(b && b.cs && b.cs.bp)); }
    const jump = Math.max(...seq.slice(1).map((v, i) => Math.abs(v - seq[i]))), flips = on.slice(1).filter((v, i) => v !== on[i]).length;
    T('Its review 2: Real\'s /light alone (no live store — a read every 9 s), the clock running, nothing happening: the chance never jumps (under 1.5 points a second) and the move goes off once at most, never on and off', () => [seq.every(Number.isFinite) && on[0] && jump < 0.015 && flips <= 1, { jump, flips, seq: seq.map(v => +(v * 100).toFixed(1)) }]); }
  // 3. the store: the ball dated where it changed; a basket's push naming the scorer
  { const S2 = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } }), r2 = rec0(); S2.cur.preds = { pre: r2, live: null, half: null, live2: null }; S2.cur.data = r2;
    const g2 = (ss, poss, a = 101, h = 102) => ({ ...game(4, 0, ss, a, h), possessionTeamId: poss }), bpOf = () => { const b = S2.liveBase(r2, S2.cur.game, {}); return b && b.cs && b.cs.bp; };
    Object.assign(S2.cur, { sport: 'nba', key: `nba:${GID}`, gameId: GID, watch: { sport: 'nba', id: GID }, game: game(4, 0, 59, 101, 102), gameAt: Date.now(), liveBox: box(), boxAt: Date.now(), phase: 'done' });
    const t0 = Date.now() - 40000; S2.storeGame(S2.pickGame(g2(59, H)), t0); S2.storeGame(S2.pickGame(g2(58, A)), t0 + 1000);
    for (let i = 1; i <= 30; i++) S2.storeGame(S2.pickGame(g2(58 - i, A)), t0 + 1000 + i * 1000); // (30 s of running clock, one push a second, AWY's ball all through)
    const b30 = bpOf(), now = Date.now();
    S2.storeGame(S2.pickGame(g2(27, A, 101, 104)), now - 1500); const bNew = bpOf(); // (HOM scores, the push still AWY's: after HOM's basket the ball is AWY's — a new trip)
    S2.storeGame(S2.pickGame(g2(26, A, 103, 104)), now - 1000); const bLag = bpOf(); // (AWY scores, and the push still names AWY: Real's field behind the basket)
    S2.storeGame(S2.pickGame(g2(25, H, 103, 104)), now - 500); const bMoved = bpOf(); // (the value moves: HOM's ball)
    T('Its review 3: Real\'s store — the same ball over 30 s of running clock no longer counts (each push re-dated it); the other side\'s basket starts a new trip; a push naming the side that just scored moves nothing until the value moves', () => [!b30 && bNew && bNew.side === 'a' && bNew.w === 1 && !bLag && bMoved && bMoved.side === 'h', { b30, bNew, bLag, bMoved }]);
  }
  // 4. the newest sighting first, across both sources
  { const S3 = load(NAMES, { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } }), r3 = rec0(); S3.cur.preds = { pre: r3, live: null, half: null, live2: null }; S3.cur.data = r3;
    const g3 = (ss, poss) => ({ ...game(4, 0, ss, 101, 102), possessionTeamId: poss }), bpOf = () => { const b = S3.liveBase(r3, S3.cur.game, {}); return b && b.cs && b.cs.bp; };
    Object.assign(S3.cur, { sport: 'nba', key: `nba:${GID}`, gameId: GID, watch: { sport: 'nba', id: GID }, game: game(4, 0, 30, 101, 102), gameAt: Date.now(), liveBox: box(), boxAt: Date.now(), phase: 'done' });
    const t = Date.now(); S3.storeGame(S3.pickGame(g3(30, A)), t - 9000); S3.storeGame(S3.pickGame(g3(29, H)), t - 8000); // (the store live: AWY → HOM)
    (typeof S3.bpSee === 'function' ? S3.bpSee : () => null)(g3(29, A), t - 6000); const bLight = bpOf(); // (a /light read naming AWY while the store is live: older news)
    S3.storeGame(S3.pickGame(g3(26, A)), t - 100); S3.storeGame(S3.pickGame(g3(26, null)), t); const bNull = bpOf(); // (AWY's ball — a steal —, then a dead ball: null, the newest of all)
    T('Its review 4: the newest sighting first — a dead ball (null) after an older side moves nothing; while the store is live a /light read changes nothing', () => [bLight && bLight.side === 'h' && bLight.src === 'store' && !bNull, { bLight, bNull }]);
  }
  // 5. the tile's clock runs with the LIVE line's
  { const gT = game(4, 0, 23, 101, 102); setGame(gT); fresh(); F('lgsSee')({ ...gT, possessionTeamId: H }); S.view.tab = 'team';
    T('Its review 5: the Winner tile\'s clock runs with the LIVE line\'s (.gclk), never Real\'s last number standing', () => { const h = String(S.predHtml() || ''), m = /<div class="ts bpt"[^>]*>.*?<\/div>/.exec(h); return [!!m && /<span class="gclk">0:23<\/span>/.test(m[0]), m ? m[0].slice(0, 300) : 'no tile line']; }); }
}

// ── 1. its re-review (each check below fails on bea0679) ──────────────────────────────────────────────────────────────────────────
{
  const rec = rec0(); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec; F('tagBets')(rec.pred, NM, 'nba');
  const bpNow = () => { const b = S.liveBase(rec, S.cur.game, {}); return b && b.cs && b.cs.bp; };
  // 1. the hold on the side that just scored, through a dead ball
  const g1 = game(4, 0, 40, 101, 102); setGame(g1); fresh(); const t = Date.now();
  F('bpSee')({ ...g1, possessionTeamId: H }, t - 6000); // (HOM's ball, up 1)
  const g2 = { ...g1, homeTeamScore: 104, timeRemainingSeconds: 33 }; setGame(g2);
  F('bpSee')({ ...g2, possessionTeamId: H }, t - 4000); const h1 = bpNow(); // (HOM scores; Real still names HOM: held)
  F('bpSee')({ ...g2, possessionTeamId: null }, t - 3000); F('bpSee')({ ...g2, possessionTeamId: H }, t - 2500); const h2 = bpNow(); // (a dead ball, then HOM named again at the same score)
  F('bpSee')({ ...g2, possessionTeamId: A }, t - 2000); const h3 = bpNow(); // (Real names AWY: the hold let go)
  T('Its re-review 1: the side that just scored, while Real still names it, is held through a dead ball (scorer → null → scorer at the same score: nothing moves); Real naming the other side lets it go', () => [!h1 && !h2 && h3 && h3.side === 'a', { h1, h2, h3 }]);
  setGame(g1); fresh(); F('bpSee')({ ...g1, possessionTeamId: H }, t - 6000); setGame(g2); F('bpSee')({ ...g2, possessionTeamId: H }, t - 4000); F('bpSee')({ ...g2, possessionTeamId: null }, t - 3000);
  const g3 = { ...g2, awayTeamScore: 103, timeRemainingSeconds: 25 }; setGame(g3); F('bpSee')({ ...g3, possessionTeamId: H }, t - 1000); const h4 = bpNow(); // (AWY scores: the score moved again — HOM's ball is a new trip)
  T('(guard) …and the score moving again decides it afresh (AWY scores: HOM\'s ball is a new trip, the move on for HOM)', () => [h4 && h4.side === 'h' && h4.w === 1, h4]);
  // 2. the tile's words when the bound took the free throws off the margin
  const gB = game(4, 0, 20, 101, 102, { homeInBonus: true }); setGame(gB); fresh(); F('lgsSee')({ ...gB, possessionTeamId: H }); S.view.tab = 'team';
  const bB = bpNow();
  T('Its re-review 2: the foul game at its bound (0:20, up 1 with the ball, in the bonus — bonus and no bonus the same chance): the tile says "fouled — two shots, priced in the total", never that the chance moved for them', () => { const h = txt(S.predHtml()); return [bB && bB.foul && bB.cap < 1 && /HOM ball · up 1 · 0:20 — HOM \d+% \(with AWY's ball: \d+%\) · fouled — two shots, priced in the total/.test(h), (/HOM ball[^·]*·[^·]*·[^—]*—[^·]*·[^.]*/.exec(h) || [h.slice(0, 300)])[0]]; });
  // 3. the fade: whole through a trip (14 s), to nothing at 24 s
  const ws = []; for (let run = 0; run <= 30; run++) { const gs = game(4, 1, 40, 101, 102), gn = game(4, Math.floor((100 - run) / 60), (100 - run) % 60, 101, 102); setGame(gn); fresh(); F('lgsSee')({ ...gs, possessionTeamId: H }); const b = bpNow(); ws.push(b ? b.w : 0); }
  const mono = ws.every((v, i) => !i || v <= ws[i - 1] + 1e-12);
  T('Its re-review 3: the fade — whole for 14 s of running clock (a trip, a leader running the clock keeps it), half at 19 s, none from 24 s, never back up', () => [ws[0] === 1 && ws[14] === 1 && Math.abs(ws[19] - 0.5) < 1e-9 && ws[24] === 0 && ws[30] === 0 && mono, { w: ws.map(v => +v.toFixed(2)) }]);
}

// ── 2. late news for a rotation player the reading didn't project; "missed his last 2" ──────────────────────────────────────
{
  const rec = rec0(); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
  const g = game(1, 12, 0, 0, 0, { status: 'scheduled', dateTime: new Date(Date.now() + 40 * 60000).toISOString() });
  const pl = (id, tid, nm, pos, mins, st = '') => ({ id, teamId: tid, firstName: nm.split(' ')[0], lastName: nm.split(' ')[1], position: pos, injuryStatus: st, seasonAverages: { minutes: mins, points: 8 } });
  const list = st => [pl(1, H, 'Kai Starr', 'G', 34), pl(6, H, 'Dex Vale', 'F', 18.4, st), pl(7, H, 'Eli Cole', 'F', 19), pl(8, H, 'Fin Ross', 'F-C', 13), pl(4, H, 'Bo Lund', 'G', 29), pl(9, H, 'Gus Low', 'F', 4, st), pl(11, A, 'Ike Knox', 'G', 33)];
  const n0 = S.lnSnap({ game: g, players: { players: list('') } }, 'nba'), n1 = S.lnSnap({ game: g, players: { players: list('Out') } }, 'nba');
  T('2. lnSnap keeps each basketball player\'s season minutes and position (rm) — never stored with the reading (news0)', () => [n1 && n1.rm && n1.rm[6] && n1.rm[6][2] === 18.4 && n1.rm[6][3] === 'F' && /if \(n0\) \{ delete n0\.rm; out\.news0 = n0; \}/.test(SRC), n1 && n1.rm]);
  const items = S.lnDiff(n0, n1, rec), it = items.find(x => x.name === 'Dex Vale');
  T('…a rotation player the reading didn\'t project, now Out: said, with the projected teammates at his position nearest his role', () => [it && it.kind === 'rot' && it.min === 18.4 && Array.isArray(it.lift) && it.lift[0] === 'Eli Cole' && it.lift.includes('Fin Ross') && !it.lift.includes('Bo Lund') && !it.lift.includes('Kai Starr'), items]);
  T('(guard) …not a fringe player (4 min a game)', () => [!items.some(x => x.name === 'Gus Low'), items.map(x => x.name)]);
  T('(guard) …and never a reason to read again (lnHard), never on a prop card of his', () => [!/kind === 'rot'/.test(SRC.slice(SRC.indexOf('const lnHard ='), SRC.indexOf('const lnHard =') + 200)) && items.every(x => x.kind === 'rot'), items.map(x => x.kind)]);
  const r1 = { ...rec, news0: n0, news: { at: Date.now(), items } };
  T('…lnNote: "Dex Vale (HOM) is now Out — not in this reading\'s projections (~18 min a game) · more minutes likely for Eli Cole, …"', () => { const h = txt(S.lnNote(r1)); return [/Dex Vale \(HOM\) is now Out — not in this reading's projections \(~18 min a game\) · more minutes likely for Eli Cole/.test(h), h]; });
  T('(guard) …another sport: none', () => { const n0h = S.lnSnap({ game: { ...g, sport: 'nhl' }, players: { players: list('') } }, 'nhl'), n1h = S.lnSnap({ game: { ...g, sport: 'nhl' }, players: { players: list('Out') } }, 'nhl'); return [!S.lnDiff(n0h, n1h, { ...rec, sport: 'nhl' }).some(x => x.kind === 'rot'), 'nhl']; });
  // missed his last 2 — listed active
  const fin = (gid, mins) => ({ gameId: gid, gameStatus: 'closed', didNotPlay: mins === 0, played: mins > 0, statValues: mins ? sv(mins, 1, '4/9', '1/4', '2/2', 11) : [], minutes: mins });
  const d = { game: { id: GID }, key: [{ id: 1, teamId: H, firstName: 'Kai', lastName: 'Starr' }, { id: 7, teamId: H, firstName: 'Eli', lastName: 'Cole' }],
    feeds: [{ playerBoxScores: [fin(901, 0), fin(902, 0), fin(903, 31), fin(904, 33), fin(905, 30)] }, { playerBoxScores: [fin(901, 20), fin(902, 0), fin(903, 18)] }], players: { players: list('') } };
  const mg = F('mgKeep')(d, 'nba');
  T('…mgKeep: a key player out of his side\'s last 2 in his log (Eli Cole missed 1: none)', () => [mg && Array.isArray(mg['1']) && mg['1'][1] === 2 && mg['1'][0] === 'Kai Starr' && !mg['7'], mg]);
  const rm = { ...rec, mg, news0: n0 }; S.cur.preds = { pre: rm, live: null, half: null, live2: null }; S.cur.data = rm; setGame(g, { liveBox: [] });
  T('…the card\'s badge: "missed his last 2 — listed active"', () => { const h = txt(S.mgTagHtml('Kai Starr', rm)); return [h === 'missed his last 2 — listed active', h]; });
  const rq = { ...rm, news0: S.lnSnap({ game: g, players: { players: list('').map(p => (p.id === 1 ? { ...p, injuryStatus: 'Questionable' } : p)) } }, 'nba') }; S.cur.preds = { pre: rq, live: null, half: null, live2: null }; S.cur.data = rq;
  T('…none when Real gives him a status (Questionable: qsTagHtml says it)', () => { const h = S.mgTagHtml('Kai Starr', rq); return [h === '', h]; });
  S.cur.preds = { pre: rm, live: null, half: null, live2: null }; S.cur.data = rm; setGame(game(1, 8, 0, 10, 12));
  T('…none once Real\'s box has him on', () => { const h = S.mgTagHtml('Kai Starr', rm); return [h === '', h]; });
  T('…drawn beside his name on the prop cards (propRow, the Live board)', () => [/\$\{rstTagHtml\(t\.player, cur\.data\)\}\$\{mgTagHtml\(t\.player, cur\.data\)\}/.test(SRC) && /\$\{rstTagHtml\(t\.player, rec\)\}\$\{mgTagHtml\(t\.player, rec\)\}/.test(SRC), 'source']);
}

// ── 3. a hot or cold start; 4. the clutch shots ────────────────────────────────────────────────────────────────────────────
{
  const fin = (gid, t3, fg) => ({ gameId: gid, gameStatus: 'closed', played: true, statValues: sv(32, 2, fg, t3, '3/4', 20), minutes: 32 });
  const d = { game: { id: GID }, teamIds: [A, H], key: [{ id: 1, teamId: H, firstName: 'Kai', lastName: 'Starr' }],
    feeds: [{ playerBoxScores: Array.from({ length: 10 }, (_, i) => fin(800 + i, '4/11', '8/18')) }] };
  const hs = F('hsKeep')(d, 'nba');
  T('3. hsKeep: his makes and tries in his last games (36% from three, 44% from the field)', () => [hs && Array.isArray(hs['1']) && hs['1'][2] === 40 && hs['1'][3] === 110 && hs['1'][0] === 80 && hs['1'][1] === 180 && hs['1'][6] === 10, hs]);
  const rec = rec0({ hs }); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec; F('tagBets')(rec.pred, NM, 'nba');
  setGame(game(2, 6, 0, 50, 52), { liveBox: box('9/14', '7/10') });
  const t3 = rec.pred.player_props[1], tp = rec.pred.player_props[0], tr = rec.pred.player_props[2];
  T('…7 of 10 from three tonight: "3P 7 of 10 tonight · his 36% on file ▲ — the rest is priced at the reading\'s rate for him"', () => { const h = txt(S.hsHtml(t3, rec)); return [h === "3P 7 of 10 tonight · his 36% on file ▲ — the rest is priced at the reading's rate for him", h]; });
  T('…the live card draws it (trackHtml)', () => { const h = txt(S.trackHtml(tp, true, rec)); return [/3P 7 of 10 tonight · his 36% on file ▲/.test(h), h]; });
  T('…a rebounds card: none', () => { const h = S.hsHtml(tr, rec); return [h === '', h]; });
  setGame(game(2, 6, 0, 50, 52), { liveBox: box('2/12', '0/8') });
  T('…cold: "3P 0 of 8 tonight · his 36% on file ▼"', () => { const h = txt(S.hsHtml(t3, rec)); return [/^3P 0 of 8 tonight · his 36% on file ▼/.test(h), h]; });
  setGame(game(2, 6, 0, 50, 52), { liveBox: box('6/13', '4/10') });
  T('(guard) …his usual hand (4 of 10): nothing', () => { const h = S.hsHtml(t3, rec); return [h === '', h]; });
  // 4. clutch: CLUTCH TIME's counts from every play of the recent games (pbpExtras' cl and clp)
  const sm = (gid, tsh, kai) => ({ a: H, h: 99, x: { a: { cl: [tsh, 4, 3, 1, 2, 9, 1, 12] }, h: { cl: [5, 2, 1, 0, 1, 5, 0, 7] } }, clp: { 1: kai, 55: [3, 1, 2] } });
  const dc = { game: { id: GID }, teamIds: [A, H], key: [{ id: 1, teamId: H, firstName: 'Kai', lastName: 'Starr' }], extra: { pbp: { 701: sm(701, 8, [3, 1, 3]), 702: sm(702, 7, [2, 1, 2]), 703: sm(703, 6, [2, 1, 3]), 704: { a: H, h: 98, x: { a: {}, h: {} }, clp: {} } } } };
  const ct = F('ctKeep')(dc, 'nba');
  T('4. ctKeep: the side\'s clutch shots and games, his shots, makes and points in them', () => [ct && ct.t && JSON.stringify(ct.t[String(H)]) === '[21,3,4]' && JSON.stringify(ct.p['1']) === `[7,3,8,"${H}"]` && !ct.p['55'], ct]);
  const rc = rec0({ ct }); S.cur.preds = { pre: rc, live: null, half: null, live2: null }; S.cur.data = rc; F('tagBets')(rc.pred, NM, 'nba');
  F('lgsSee')(game(4, 3, 10, 101, 103)); setGame(game(4, 3, 10, 101, 103));
  T('…in clutch time his points card: "late and close: 33% of HOM\'s clutch shots on file (7 of 21 in 3 games, 3 made, 8 pts)"', () => { const h = txt(S.ctHtml(rc.pred.player_props[0], rc)); return [h === "late and close: 33% of HOM's clutch shots on file (7 of 21 in 3 games, 3 made, 8 pts)", h]; });
  T('…drawn on the live card (trackHtml)', () => { const h = txt(S.trackHtml(rc.pred.player_props[0], true, rc)); return [/late and close: 33% of HOM's clutch shots/.test(h), h]; });
  setGame(game(2, 3, 10, 51, 53));
  T('(guard) …not in clutch time: none', () => { const h = S.ctHtml(rc.pred.player_props[0], rc); return [h === '', h]; });
  T('(guard) …a rebounds card: none', () => { setGame(game(4, 3, 10, 101, 103)); const h = S.ctHtml(rc.pred.player_props[2], rc); return [h === '', h]; });
  T('…kept on the saved reading (hs, ct, mg) — and 1.67.0 (c)\'s sh / sv / rn, put on recNow alone before', () => [/for \(const k of \['sh', 'sv', 'rn'\]\) if \(recNow\[k\]\) out\[k\] = recNow\[k\]; const hs = hsKeep\(data, sport\), ct = ctKeep\(data, sport\), mg = mgKeep\(data, sport\);/.test(SRC), 'source']);
  // slimOld lets them go
  const DAY = 864e5, now = Date.now(), rd = { at: now - 50 * DAY, ver: '1.67.0', kind: 'pre', sport: 'nba', pred: { team_picks: [], player_props: [], player_projections: [] }, gen: { team: [], props: [] }, hs, ct, mg: { 1: ['Kai Starr', 2, String(H), ''] }, sh: { a: [1, 2] }, sv: { 1: [3, 4] }, rn: { 1: ['Kai Starr', 1] }, graded: { at: now - 40 * DAY, picks: [], learned: 1, learn: { sv: 1 } } };
  const store = { settings: { minConf: 60, learn: true }, 'pred:nba:1': JSON.parse(JSON.stringify(rd)) }, X = load(['slimOld'], store);
  T('…slimOld lets them go with the rest', () => { const ok = X.slimOld('pred:nba:1', store['pred:nba:1'], now), v = X.store['pred:nba:1']; return [ok === true && v && !('hs' in v) && !('ct' in v) && !('mg' in v), v && Object.keys(v)]; });
  T('Its review 6: …and 1.67.0 (c)\'s sh / sv / rn, saved since this group, go too', () => { const v = X.store['pred:nba:1']; return [v && v.slim && !('sh' in v) && !('sv' in v) && !('rn' in v), v && Object.keys(v)]; });
}

// ── 5. on the floor now; 6. the scoring drought ─────────────────────────────────────────────────────────────────────────────
{
  const rec = rec0(); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
  setGame(game(2, 3, 0, 50, 52));
  T('5. "On the floor — AWY: Knox 16m 2F, Webb 15m 1F, … · HOM: Starr 16m 3F, …, Vale 11m 1F", starters in bold', () => { const raw = S.flrHtml(S.cur.game, 'nba', NM), h = txt(raw); return [/^On the floor — AWY : Knox 16m 2F, Webb 15m 1F, Lam 15m 1F, Ng 14m, Ott 14m 1F · HOM : Starr 16m 3F, Reyes 15m 1F, Lund 14m, Hart 14m 2F, Vale 11m 1F$/.test(h) && /<b>Starr<\/b>/.test(raw) && !/<b>Vale<\/b>/.test(raw), h]; });
  T('…under the Spread tile (ladSpread)', () => { const x = S.ladSpread(rec); return [x && /On the floor — AWY/.test(txt(x.html)), x && txt(x.html).slice(0, 400)]; });
  setGame(game(2, 0, 0, 50, 52, { periodName: 'Half' }));
  T('…nothing at a break', () => { const h = S.flrHtml(S.cur.game, 'nba', NM); return [h === '', h]; });
  setGame(game(2, 3, 0, 50, 52), { boxAt: Date.now() - 200000 });
  T('…nothing from an old box', () => { const h = S.flrHtml(S.cur.game, 'nba', NM); return [h === '', h]; });
  // 6. the drought: box reads of the game on screen, at Real's clock when each landed
  const st = (fa, fh, sa, sh, fr) => ({ gameBoxScore: { teamBoxScores: TEAMBOX({ fg: `${fa}/40` }, { fg: `${fh}/40` }), periods: [{ sequence: 1, label: '1st', awayTeamScore: 25, homeTeamScore: 26 }, { sequence: 2, label: '2nd', awayTeamScore: sa - 25, homeTeamScore: sh - 26 }] }, ...(fr ? { stats: { differential: { scrubFrames: fr } } } : {}) });
  const W = { sport: 'nba', id: GID };
  // frames a minute apart: HOM's last points at 12:00 played (x 0.25) — before this tab's first box
  const fr = [{ x: '0.000', awayScore: 0, homeScore: 0 }, { x: '0.229', awayScore: 22, homeScore: 24 }, { x: '0.250', awayScore: 25, homeScore: 30 }, { x: '0.271', awayScore: 27, homeScore: 30 }, { x: '0.292', awayScore: 30, homeScore: 30 }];
  setGame(game(2, 10, 0, 40, 30)); F('frSee')(GID, st(15, 12, 40, 30, fr)); F('dgSee')(W, st(15, 12, 40, 30), Date.now() - 30000);
  setGame(game(2, 9, 50, 42, 30)); F('dgSee')(W, st(16, 12, 42, 30), Date.now() - 20000);
  setGame(game(2, 5, 0, 42, 30)); F('dgSee')(W, st(16, 12, 42, 30), Date.now() - 1000);
  T('6. "AWY: no field goal for 4:50" (its last basket seen between two boxes 10 s apart) · "HOM: no field goal in the last 7:00" (Real\'s frames)', () => { const h = txt(S.dgHtml('nba', S.cur.game, 'AWY', 'HOM')); return [/AWY : no field goal for 4:50/.test(h) && /HOM : no field goal in the last 7:00/.test(h), h]; });
  T('…beside the run line on the Spread tile (ladSpread), from every box readLiveBox0 reads', () => { const x = S.ladSpread(rec); return [x && /no field goal for 4:50/.test(txt(x.html)) && /if \(st\) pushSee\(watch, st, boxAt\);[^\n]*\n\s*if \(st\) dgSee\(watch, st, boxAt\);/.test(SRC), x && txt(x.html).slice(0, 300)]; });
  setGame(game(2, 5, 0, 44, 30));
  T('…a side that has scored since the box: nothing for it until the next box says', () => { const h = txt(S.dgHtml('nba', S.cur.game, 'AWY', 'HOM')); return [!/AWY/.test(h) && /HOM : no field goal/.test(h), h]; });
  setGame(game(2, 8, 30, 42, 30));
  T('(guard) …under 3 minutes: nothing for AWY (1:20)', () => { const h = txt(S.dgHtml('nba', S.cur.game, 'AWY', 'HOM')); return [!/AWY/.test(h), h]; });
  setGame(game(2, 0, 0, 42, 30, { periodName: 'Half' }));
  T('…nothing at a break', () => { const h = S.dgHtml('nba', S.cur.game, 'AWY', 'HOM'); return [h === '', h]; });
}

done();
