// 1.70.0 (a) — the foul game in the live projection (the user, asked "Should I build foul-game pricing into the live projection for the last
// minute of basketball?": "Yes"). Shapes are Real's (as 1.68.0 (a)'s tests have them); the teams and numbers are made up:
//   §1 in the window (the last 4:00, whole from 2:00, any lead under 18): liveBase adds the measured extra to each side's rest — the total,
//      the team totals and the spread priced with it, and their spread wider by its measured variance;
//   §2 every guard: noNote, nhlQuiet, noEn, noCs, a made-up game, settled, overtime next, a lead of 18+, an earlier period, a reading made
//      late at this score — and (the review of ffad282) another game than the one on screen, one the games you left lend, one off the
//      panel's clock: each at its own score and clock, the same table;
//   §3 no double count with bp's foul part (1.68.0 (a)): with the foul game on, the bonus adds nothing more;
//   §4 smooth in the clock and in the lead;
//   §5 (the review of the first build) a point scored never runs against the score: the leader's chance by the lead, the total on track,
//      an Over line on one free throw — and the lead-2 overconfidence of the first build;
//   §6 the ★ stop point and §10 the path chart's back-fill carry the term (spGameAt's spAt);
//   §7 the games you left: bp, the chat's lift, a player's chat cut and the kneel cut — never a game bglLend lends (csNow's cur.watch); the
//      foul game's table and the shape do (the review of ffad282), at the lent game's own read;
//   §8 the tickers hold the foul game's held part (nums.kp) and slide only the rest; §9 the combos' score layer takes its variance;
//   §11 the Total tile's row in play, its words (the range only ever shrinks; measured offline, kept as constants);
//   §12 the re-review of 9e21c22 (the leader's chance never falls as the clock runs; level's own ramp; a big lead's last seconds);
//   §13 the re-review of de1c891 (B): the WNBA's and college's rest spread over the clock by the late game's measured scoring shape (the
//      NBA's left out), the foul game still to come from 2:00 to 8:00, the margin the clock's own, every guard, smooth, the parts adding up;
//   §14 the review of ffad282 (B): a time window's share of the rest by the shape, a game priced in the background (the games list, the
//      games you left) as on screen — at its own read, continuous at 2:00, never bp —, the live-chance check keeping the shape, an in-game
//      reading's straight line inside 2:00, a level game smooth into 2:00.
//   node tests/v170a_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 5e484a7, the first build of 1.70.0 (a) — §13's on de1c891, before B, §14's and the ones naming the review of
//   ffad282 on ffad282 —; a name the copy lacks makes its checks fail,
//   never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE && !opts.src ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const near = (x, y, e = 1e-6) => Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= e;
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

// ── the measured shape, written out here on its own (the script's comment and FOULG's table): E = A(lead) × rp × w ──
const KN = [0, 1, 2, 4, 7, 9.5, 12, 14, 16, 18];
const TAB = { nba: { A: [2.56, 2.7, 2.99, 3.28, 3.08, 2.46, 1.78, 1.15, 0.55], rl: 30, q: [3, 6, 16], sh: [0.5, 0.5, 0.52, 0.6, 0.55, 0.27, 0, 0, 0], vT: [0, 0.35, 1.66, 3.04, 4.68, 6.57, 8.79, 11.12, 13.46], vM: [4.18, 3.45, 2.78, 2.26, 1.98, 1.97, 2.13, 2.35, 2.57], vL: [1.02, 0.82, 0.61, 0.34, 0, 0, 0, 0, 0], vR: [0, 0, 0.24, 0.81, 1.55, 2.47, 3.54, 4.68, 5.82], c30: { tot: 0.75, mar: 0.55, lead: 0.88, trail: 0.99 } },
  ncaam: { A: [1.53, 2.13, 2.73, 3.93, 4.93, 4.81, 3.6, 2.4, 1.2], rl: 30, q: [1.15, 2, 16] } };
const at9 = (arr, M, end = 0) => { if (!(M > 0)) return arr[0]; for (let i = 1; i < KN.length; i++) if (M <= KN[i]) { const y1 = i === KN.length - 1 ? end : arr[i]; return arr[i - 1] + ((y1 - arr[i - 1]) * (M - KN[i - 1])) / (KN[i] - KN[i - 1]); } return end; };
// (the re-review: level has its own ramp — rl seconds, easing to the shared 20 by a lead of 2 —, and a big lead's last seconds fade as z^q)
const R9 = (M, sp = 'nba') => Math.max(TAB[sp].rl + (20 - TAB[sp].rl) * Math.min(1, M / 2), M * (M <= 6 ? 4 : M >= 16 ? 10 : 4 + (6 * (M - 6)) / 10));
const Q9 = (M, sp = 'nba') => { const [q, a, b] = TAB[sp].q; return 1 + (q - 1) * Math.max(0, Math.min(1, (M - a) / (b - a))); };
const E9 = (sp, M, s) => { const z = Math.pow(s / R9(M, sp), Q9(M, sp)), w = s <= 120 ? 1 : (240 - s) / 120; return at9(TAB[sp].A, M) * w * (z / Math.cbrt(1 + z * z * z)); };
const C9 = (k, s) => { const c = TAB.nba.c30[k]; return s >= 60 ? 1 : s <= 30 ? c : c + ((1 - c) * (s - 30)) / 30; };

// ── the made-up games: AWY @ HOM (NBA), VIS @ HST (men's college) ──
const GID = 24911, A = 30, H = 18, NM = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, DT = new Date(Date.now() - 2.2 * 3600e3).toISOString();
const game = (per, mm, ss, a, h, x = {}) => ({ id: GID, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H,
  awayTeam: { id: A, key: 'AWY', name: 'Aways' }, homeTeam: { id: H, key: 'HOM', name: 'Homes' }, period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h,
  homeInBonus: false, awayInBonus: false, awayTimeoutsLeft: 2, homeTimeoutsLeft: 1, display: { isClutchTime: false }, ...x });
const rec0 = (x = {}) => ({ at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'AWY @ HOM', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'HOM', win_probability: 55, projected_score: 'AWY 112 - HOM 114' }, projected_points: { away: 112, home: 114 },
    team_picks: [{ market: 'Moneyline', pick: 'HOM', team: 'HOM', counts: 'score', confidence: 55, reason: 'r', against: 'a' }], player_props: [], player_projections: [], poll_picks: [],
    period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }, ...x });
const NAMES = ['cur', 'view', 'settings', 'liveBase', 'trackPick', 'nhlQuiet', 'lgsSee', 'bpSee', 'bpMem', 'bpCut', 'predHtml', 'tagBets', 'ladTot', 'otcOf', 'learnedSd', 'bglLend',
  'foulGOf', 'foulGCut', 'foulGHtml', 'FOULG', 'MDL_V', 'tickAt', 'spGameAt', 'spGen', 'genWhole', 'sgpPrep', 'sgpScoreLayer', 'ppFillPrice',
  'hoopsG', 'foulGF', 'HOOPS_G', 'HOOPS_GK', 'projLive', 'winHtml', 'winRest', 'hoopsWin'];
const SET = { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } };
const S = load(NAMES, SET);
const F = (n, X = S) => (typeof X[n] === 'function' ? X[n] : () => null);
const fresh = (X = S) => { try { X.bpMem.clear(); } catch { /* a build without it */ } };
const setGame = (g, X = S, sp = g.sport || 'nba') => { Object.assign(X.cur, { sport: sp, key: `${sp}:${g.id}`, gameId: g.id, watch: { sport: sp, id: g.id }, game: g, gameAt: Date.now(), liveBox: [], boxAt: Date.now(), livePeriods: [], liveTeamBox: [], phase: 'done' }); };
const TOT = { market: 'Total Points', pick: 'Over 207.5', team: 'game', counts: 'score' }, SPR = { market: 'Spread', pick: 'HOM -5.5', team: 'HOM', counts: 'score' };
const HTT = { market: 'HOM Total Points', pick: 'Over 107.5', team: 'HOM', counts: 'score' }, ATT = { market: 'AWY Total Points', pick: 'Over 101.5', team: 'AWY', counts: 'score' };
const FAR = { market: 'Total Points', pick: 'Under 400.5', team: 'game', counts: 'score' };
const fgOf = b => (b && b.cs && b.cs.fg) || null, sum = b => (b ? b.ra + b.rh : NaN);
const rec = rec0(); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec; F('tagBets')(rec.pred, NM, 'nba');
const E6 = E9('nba', 6, 48), sh6 = at9(TAB.nba.sh, 6);

// ── §1 in the window: HOM up 6 with 0:48 left ────────────────────────────────────────────────────────────────────────────────
{
  const g = game(4, 0, 48, 100, 106); setGame(g); fresh();
  const b = S.liveBase(rec, S.cur.game, {}), b0 = S.liveBase(rec, S.cur.game, { noEn: true }), x = fgOf(b);
  T(`§1 HOM up 6 with 0:48 left: the rests carry the measured extra — +${E6.toFixed(2)} points (A at 6 between the knots 4 and 7, × the ramp at 48 s of R = 24), HOM's share ${(100 * sh6).toFixed(0)}%, marked cs.fg`, () =>
    [x && near(sum(b) - sum(b0), E6, 1e-6) && near(b.rh - b0.rh, E6 * sh6, 1e-6) && near(b.ra - b0.ra, E6 * (1 - sh6), 1e-6) && x.side === 'h' && x.M === 6 && b.cs.ch === true, { fg: x, d: sum(b) - sum(b0), E6 }]);
  const vT = at9(TAB.nba.vT, 6) * E6 * C9('tot', 48), vM = at9(TAB.nba.vM, 6) * E6 * C9('mar', 48), vL = at9(TAB.nba.vL, 6) * E6 * C9('lead', 48), vR = at9(TAB.nba.vR, 6) * E6 * C9('trail', 48);
  T('…and the extra variance of what is still to come on liveBase\'s answer (vx): the total\'s, the margin\'s, the leader\'s and the trailer\'s, each its measured factor × the extra, × its 0:30–1:00 taper at 48 s', () =>
    [b && b.vx && near(b.vx.tot, vT, 1e-6) && near(b.vx.mar, vM, 1e-6) && near(b.vx.h, vL, 1e-6) && near(b.vx.a, vR, 1e-6) && !(b0 && b0.vx), { vx: b && b.vx, want: { vT, vM, vL, vR } }]);
  const st = t => S.trackPick(t, false, rec, S.cur.game, S.cur.liveBox), s0 = t => S.trackPick(t, false, rec, S.cur.game, S.cur.liveBox, { noEn: true });
  const tt = st(TOT), t0 = s0(TOT), sp = st(SPR), p0 = s0(SPR), ht = st(HTT), h0 = s0(HTT), at = st(ATT), a0 = s0(ATT);
  T('…the total: "expected ~6.8 more" (3.8 without it), Over 207.5 priced higher, its spread √(s² + vx.tot)', () =>
    [tt && t0 && near(tt.nums.more - t0.nums.more, E6, 1e-6) && tt.p > t0.p + 0.05 && near(tt.nums.spread.s ** 2 - t0.nums.spread.s ** 2, b.vx.tot, 1e-6) && /expected ~6\.8 more/.test(tt.txt), { p: tt && tt.p, p0: t0 && t0.p, txt: tt && tt.txt }]);
  T('…each side\'s total: HOM\'s rest + its share with the leader\'s variance, AWY\'s + the rest with the trailer\'s — both Overs priced higher', () =>
    [ht && h0 && at && a0 && near(ht.nums.more - h0.nums.more, E6 * sh6, 1e-6) && near(at.nums.more - a0.nums.more, E6 * (1 - sh6), 1e-6) && near(ht.nums.spread.s ** 2 - h0.nums.spread.s ** 2, b.vx.h, 1e-6) && near(at.nums.spread.s ** 2 - a0.nums.spread.s ** 2, b.vx.a, 1e-6) && ht.p > h0.p && at.p > a0.p, { h: [ht && ht.p, h0 && h0.p], a: [at && at.p, a0 && a0.p] }]);
  T('…the spread: HOM −5.5\'s margin moved by the leader\'s share less the trailer\'s, its spread √(s² + vx.mar) — wider', () =>
    [sp && p0 && near(sp.nums.more - p0.nums.more, E6 * (2 * sh6 - 1), 1e-6) && near(sp.nums.spread.s ** 2 - p0.nums.spread.s ** 2, b.vx.mar, 1e-6), { p: sp && sp.p, p0: p0 && p0.p }]);
  T('(guard) …every line it priced is marked for the drift trigger (en) and the live-chance check (csm) — each prices it again without', () => [[tt, sp, ht, at].every(z => z && z.en === true && z.csm === true), [tt, sp, ht, at].map(z => z && [z.en, z.csm])]);
  T('(guard) …the overtime chance on the Spread tile (otcOf) carries the margin\'s extra variance', () => {
    const o = S.otcOf(rec, S.cur.game, 'nba'), s5 = S.learnedSd('nba', 'mar', 0.5), sd0 = Math.sqrt((s5 / Math.SQRT1_2) ** 2 * Math.max(0.0008, b.fNow));
    return [o && near(o.sd ** 2, sd0 ** 2 + b.vx.mar, 1e-6), { sd: o && o.sd, sd0 }]; });
  const go = game(5, 0, 48, 112, 118); setGame(go); fresh(); const bo = S.liveBase(rec, S.cur.game, {}), bo0 = S.liveBase(rec, S.cur.game, { noEn: true });
  T('…in an overtime\'s last minutes too (the same table: 88 overtime periods measured, 2.10 points against 2.46)', () => [fgOf(bo) && near(sum(bo) - sum(bo0), E6, 1e-6), { fg: fgOf(bo) }]);
}

// ── §2 the guards ────────────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const g = game(4, 0, 48, 100, 106); setGame(g); fresh();
  const b1 = S.liveBase(rec, S.cur.game, {}), none = b => !!b && !fgOf(b) && !b.vx, on1 = !!fgOf(b1) || !has('foulGCut'); // (a guard: on where the term is, and holds on a copy without it)
  T('(guard) §2 never at a reading\'s own moment: noNote, nhlQuiet', () => [on1 && none(S.liveBase(rec, S.cur.game, { noNote: true })) && none(S.nhlQuiet(() => S.liveBase(rec, S.cur.game, {}))), 'noNote / nhlQuiet']);
  T('(guard) …never in the drift trigger\'s price (noEn) or the live-chance check\'s (noCs)', () => [on1 && none(S.liveBase(rec, S.cur.game, { noEn: true })) && none(S.liveBase(rec, S.cur.game, { noCs: true })), 'noEn / noCs']);
  T('(guard) …never a made-up game (Wait for the drop\'s, a kick-off stand-in)', () => [on1 && none(S.liveBase(rec, { ...g, madeUp: true }, {})) && none(S.liveBase(rec, { ...g, kickoff: true }, {})), 'madeUp / kickoff']);
  const x1 = fgOf(b1), Ex = (M, s) => { const x = F('foulGOf')('nba', M, s); return x ? x.E : NaN; };
  T('§2 another game than the one on screen (the review of ffad282: the games list prices its games so) takes the same table at its own score and clock', () => {
    const g2 = { ...g, id: GID + 7 }, b = S.liveBase(rec, g2, {}), b0 = S.liveBase(rec, g2, { noEn: true });
    return [!!x1 && !!fgOf(b) && near(fgOf(b).E, x1.E, 1e-9) && near(fgOf(b).ea, x1.ea, 1e-9) && near(sum(b) - sum(b0), x1.E, 1e-6), { b: fgOf(b), on: x1 }]; });
  T('§2 …a game the games you left lend (bglLend swaps cur.game, never cur.watch): the table at the lent game\'s own read — the same as on screen —, the tickers\' hold (fgk) the screen\'s alone', () => {
    const g2 = { ...g, id: GID + 9 }, b = S.bglLend(`nba:${GID + 9}`, g2, null, S.cur.preds, rec, () => S.liveBase(rec, S.cur.game, {})), b0 = S.bglLend(`nba:${GID + 9}`, g2, null, S.cur.preds, rec, () => S.liveBase(rec, S.cur.game, { noEn: true }));
    return [!!x1 && !!fgOf(b) && near(fgOf(b).E, x1.E, 1e-9) && near(sum(b) - sum(b0), x1.E, 1e-6) && !b.fgk && !!b1.fgk, { lent: b && b.cs, fgk: [b && b.fgk, b1 && b1.fgk] }]; });
  T('§2 …a game 8 s off the clock on screen (a box\'s moment): priced at its own clock — the table at 0:40, never slid to the clock on screen', () => {
    const b = S.liveBase(rec, { ...g, timeRemainingSeconds: 40 }, {}); return [!!fgOf(b) && near(fgOf(b).E, Ex(6, 40), 1e-9) && !near(Ex(6, 40), Ex(6, 48), 1e-3), { E: fgOf(b) && fgOf(b).E, at40: Ex(6, 40), at48: Ex(6, 48) }]; });
  const sp = (mm, ss, a, h, x = {}) => { const gg = game(4, mm, ss, a, h, x); setGame(gg); fresh(); return S.liveBase(rec, S.cur.game, {}); };
  // (1.70.3 (A): overtime next — level at "End 4th" — now takes the overtime's own foul game at its tip, foulGTip: its spread only (E 0 at
  //  the tip, a level lead's extra comes in the overtime's last 2:00 as before), so the price at "End 4th" is the overtime's at 5:00 — the
  //  NBA's "+3.5" 72.1% both, where 5d23c56 (1.70.2) had 81.7% at "End 4th" and 78.1% at the tip; the final still takes none)
  T('(guard) …settled (the final) takes none; overtime next (level at the end of regulation) takes the overtime\'s own at its tip — its spread, no points (1.70.3 (A))', () => {
    const fin = sp(0, 0, 100, 106, { status: 'closed', isClosed: true, periodName: 'Final' }), e4 = sp(0, 0, 106, 106, { periodName: 'End 4th' }), x = fgOf(e4), tip = has('foulGTip');
    return [none(fin) !== false && (tip ? !!x && x.E === 0 && !!e4.vx && e4.vx.mar > 0 : none(e4) !== false), { e4: x && { E: x.E, vx: e4.vx } }]; });
  T('…every lead under 18 takes it — level, 1, 2, 11, 17 (the first build: 3–10 only, the cliff at its edges) —; 18 and up none', () => {
    const on = [0, 1, 2, 11, 17].map(M => fgOf(sp(0, 48, 106 - M, 106))), off = [18, 25].map(M => sp(0, 48, 106 - M, 106));
    return [on.every(Boolean) && on[0].side === '' && off.every(none), on.map(x => x && [x.side, +x.E.toFixed(2)])]; });
  T('(guard) …outside the points\' window (4:30 left) no points and the total priced as without it — only the margin\'s spread comes in there, from 10:00 (the re-review) —; in an earlier period (the 3rd\'s last minute) none', () => {
    const b = sp(4, 30, 100, 106), t = S.trackPick(TOT, false, rec, S.cur.game, S.cur.liveBox), t0 = S.trackPick(TOT, false, rec, S.cur.game, S.cur.liveBox, { noEn: true }), x = fgOf(b);
    const g3 = game(3, 0, 48, 76, 82); setGame(g3); fresh(); const b3 = S.liveBase(rec, S.cur.game, {});
    return [!!b && (!x || x.E === 0) && (!b.vx || b.vx.tot === 0) && t && t0 && t.p === t0.p && none(b3), { p: t && t.p, p0: t0 && t0.p, fg: x }]; });
  const gl = game(4, 0, 48, 100, 106); setGame(gl); fresh();
  const rL = rec0({ kind: 'live', frac: 48 / 2880, fracRaw: 48 / 2880, live: { away: 100, home: 106, pnum: 4, period: 4 }, pred: { ...rec.pred, projected_points: { away: 103, home: 110 } } });
  T('(guard) …a reading made late at this very score keeps its own rest', () => [none(S.liveBase(rL, S.cur.game, {})), 'same score']);
  const gm = game(4, 0, 40, 100, 107); setGame(gm); fresh();
  T('(guard) …and once the score has moved since it, the foul game is added (its rest is the plain rate again)', () => [!!fgOf(S.liveBase(rL, S.cur.game, {})), fgOf(S.liveBase(rL, S.cur.game, {}))]);
}

// ── §3 no double count with bp's foul part ─────────────────────────────────────────────────────────────────────────────────────
{
  const at = (a, h, bonus, r = rec) => { const g = game(4, 0, 20, a, h, bonus ? { homeInBonus: true } : {}); setGame(g); fresh(); F('lgsSee')({ ...g, possessionTeamId: H }); return S.liveBase(r, S.cur.game, {}); };
  const yb = at(100, 104, true), nb = at(100, 104, false);
  T('(guard) §3 HOM up 4 with the ball and in the bonus at 0:20: bp\'s free throws are the foul game\'s (cs.bp.fg) — the bonus adds nothing more to the total, and the ball still moves the margin', () =>
    [yb && nb && fgOf(yb) && yb.cs.bp && yb.cs.bp.fg === 1 && yb.cs.bp.foul === true && near(sum(yb), sum(nb), 1e-9) && yb.rh - yb.ra > nb.rh - nb.ra - 1e-9 && yb.cs.bp.fa < 1 && yb.cs.bp.fh > 1, { bonus: yb && yb.cs, none: nb && nb.cs, tot: [sum(yb), sum(nb)] }]);
  const rL = rec0({ kind: 'live', frac: 20 / 2880, fracRaw: 20 / 2880, live: { away: 100, home: 104, pnum: 4, period: 4 }, pred: { ...rec.pred, projected_points: { away: 102, home: 107 } } });
  const y1 = at(100, 104, true, rL), n1 = at(100, 104, false, rL);
  T('(guard) …with no foul game (a reading made at this very score keeps its own end game) the bonus still adds bp\'s own free throws, as 1.68.0 (a) has it', () => [y1 && n1 && !fgOf(y1) && y1.cs && y1.cs.bp && y1.cs.bp.foul === true && !y1.cs.bp.fg && sum(y1) > sum(n1), { tot: [sum(y1), sum(n1)], bp: y1 && y1.cs && y1.cs.bp }]);
  { const g = game(4, 0, 20, 100, 104, { homeInBonus: true }); setGame(g); fresh(); F('lgsSee')({ ...g, possessionTeamId: H }); S.view.tab = 'team';
    T('(guard) …and the Winner tile says so: "HOM ball · up 4 · 0:20 — … · fouled — two shots, priced in the total"', () => { const h = txt(S.predHtml()); const m = /HOM ball · up 4 · 0:20 — HOM \d+% \(with AWY's ball: \d+%\) · fouled — two shots, priced in the total/.exec(h); return [!!m && !!fgOf(S.liveBase(rec, S.cur.game, {})), m ? m[0] : h.slice(0, 400)]; }); }
}

// ── §4 smooth in the clock and in the lead ─────────────────────────────────────────────────────────────────────────────────────
{
  T('(guard) §4 foulGOf: nothing from 4:00 up, coming in straight to 2:00, down to nothing at 0:00 — continuous: a hundredth of a second never moves it by 0.003 (every lead on half-points under 18, every league)', () => {
    if (typeof S.foulGOf !== 'function') return [false, 'no foulGOf'];
    let worst = 0, ok = true;
    for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw']) for (let M = 0; M < 18; M += 0.5) { let prev = 0;
      for (let i = 30000; i >= 1; i--) { const s = i / 100, x = S.foulGOf(sp, M, s), e = x ? x.E : 0; if (s >= 240 && e > 0) ok = false; worst = Math.max(worst, Math.abs(e - prev)); prev = e; }
      if (prev > 0.01) ok = false; }
    return [ok && worst < 0.003, { worst }]; });
  T('…one point of lead either way moves the extra by under 0.75 at any clock, in every league (the first build: 0 to 3.2 from 2 to 3, 4.4 to 0 from 10 to 11 in men\'s college), and it is gone at 18', () => {
    if (typeof S.foulGOf !== 'function') return [false, 'no foulGOf'];
    let worst = 0, wat = null, gone = true;
    for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw']) for (let s = 1; s < 240; s += 1) { const E = M => { const x = S.foulGOf(sp, M, s); return x ? x.E : 0; };
      for (let M = 0; M < 18; M++) { const d = Math.abs(E(M + 1) - E(M)); if (d > worst) { worst = d; wat = [sp, s, M]; } }
      if (E(18) !== 0 || E(19) !== 0) gone = false; }
    return [worst < 0.75 && gone, { worst, wat }]; });
  T('…through liveBase: HOM up 6 from 3:59 to 0:01, a fresh read each second — the extra on the rests moves by no more than the ramp\'s own slope at 0:00 a second (A / R: 0.13), rises to its whole size by 2:00 and is gone by 0:00', () => {
    const seq = []; for (let s = 239; s >= 1; s--) { const g = game(4, Math.floor(s / 60), s % 60, 100, 106); setGame(g); fresh(); const b = S.liveBase(rec, S.cur.game, {}), b0 = S.liveBase(rec, S.cur.game, { noEn: true }); seq.push(sum(b) - sum(b0)); }
    const st = Math.max(...seq.slice(1).map((v, i) => Math.abs(v - seq[i]))), at120 = seq[239 - 120], at1 = seq[seq.length - 1];
    return [seq.every(Number.isFinite) && st <= at9(TAB.nba.A, 6) / R9(6) + 1e-3 && seq[0] < 0.05 && near(at120, E9('nba', 6, 120), 1e-6) && at1 < 0.2, { step: st, first: seq[0], at120, at1 }]; });
}

// ── §5 a point scored never runs against the score (the review of the first build) ─────────────────────────────────────────────
const LG = { nba: [4, { away: 112, home: 114 }, 100], wnba: [4, { away: 82, home: 84 }, 74], ncaam: [2, { away: 70, home: 74 }, 62], ncaaw: [4, { away: 66, home: 70 }, 58] };
const lgAt = (sp, s, a, h) => { const [P, pp] = LG[sp], r = rec0({ sport: sp, pred: { ...rec.pred, projected_points: pp } }), g = { ...game(P, Math.floor(s / 60), s % 60, a, h), sport: sp };
  setGame(g, S, sp); S.cur.preds = { pre: r, live: null, half: null, live2: null }; S.cur.data = r; fresh(); return { r, g }; };
const lgPick = (sp, s, a, h, t, o = {}) => { const { r, g } = lgAt(sp, s, a, h); return S.trackPick(t, false, r, g, [], o); };
const onTrack = (sp, s, a, h) => { const z = lgPick(sp, s, a, h, FAR); return z && z.nums ? z.nums.have + z.nums.more : NaN; };
const overP = (sp, s, a, h, L, o = {}) => { const z = lgPick(sp, s, a, h, { ...FAR, pick: `Over ${L}` }, o); return z ? z.p : NaN; };
{
  T('§5 the leader\'s chance never falls as the lead grows from 1 to 13, at 1:30, 1:00, 0:45, 0:30 and 0:15 left, in every league', () => {
    const bad = [];
    for (const sp of Object.keys(LG)) { const B = LG[sp][2];
      for (const s of [90, 60, 45, 30, 15]) { let prev = -1; for (let M = 1; M <= 13; M++) { const p = lgPick(sp, s, B, B + M, { market: 'Moneyline', pick: 'HOM', team: 'HOM', counts: 'score' }).p; if (!(p >= prev - 1e-9)) bad.push([sp, s, M, +(100 * prev).toFixed(1), +(100 * p).toFixed(1)]); prev = p; } } }
    return [!bad.length, bad.slice(0, 6)]; });
  T('…one point to either side never lowers the total on track — every lead from level to 18, from 3:20 to 0:05 left, in every league (the first build: men\'s college 60-70 → 60-71 at 1:00 took it from 137.0 down)', () => {
    let worst = Infinity, wat = null;
    for (const sp of Object.keys(LG)) { const B = LG[sp][2];
      for (const s of [200, 150, 119, 90, 60, 45, 30, 20, 10, 5]) for (let M = 0; M <= 18; M++) { const t0 = onTrack(sp, s, B, B + M), dA = onTrack(sp, s, B + 1, B + M) - t0, dH = onTrack(sp, s, B, B + M + 1) - t0;
        for (const [d, w] of [[dA, 'away +1'], [dH, 'home +1']]) if (!(d >= worst)) { worst = d; wat = [sp, s, M, w]; } } }
    return [worst > 0.2, { worst, wat }]; });
  T('…an Over line on one free throw: at leads of 2 and more, from 1:59 to 0:20 left, no Over within 8 points of on track moves more than 25 points for the foul game on top of what it moves without it, and none falls by 8 more than its level end does (1.70.1: regulation\'s own price by 8 at most; a lead of 3 going to 4 takes overtime\'s path down as measured — women\'s college at 0:20, 11% → 1%) — the first build moved one 63 points (men\'s college up 2 → 3 at 0:20, Over 130.5 7% → 70%)', () => {
    const OTQ = { market: 'Will the game go to overtime?', pick: 'Yes', team: 'game', counts: 'score' }, lvP = (sp, s, a, h) => { const z = lgPick(sp, s, a, h, OTQ); return z && Number.isFinite(z.p) ? z.p : 0; };
    let lo = Infinity, la = null, hi = -Infinity, ha = null, fall = Infinity, fa = null;
    for (const sp of Object.keys(LG)) { const B = LG[sp][2];
      for (const s of [119, 100, 90, 75, 60, 50, 45, 40, 30, 25, 20]) for (let M = 2; M <= 17; M++) for (const [da, dh] of [[1, 0], [0, 1]]) {
        if (M + dh - da < 2) continue;
        const c = onTrack(sp, s, B, B + M), hv = 2 * B + M + 1;
        for (let k = -8; k <= 8; k++) { const L = Math.round(c) + k + 0.5; if (L < hv + 0.5) continue; // (a line the point settles: left out)
          const p0 = overP(sp, s, B, B + M, L), p1 = overP(sp, s, B + da, B + M + dh, L), q0 = overP(sp, s, B, B + M, L, { noEn: true }), q1 = overP(sp, s, B + da, B + M + dh, L, { noEn: true });
          const d = (p1 - p0) - (q1 - q0), here = [sp, s, M, da ? 'away +1' : 'home +1', L, +(100 * p0).toFixed(1), +(100 * p1).toFixed(1), +(100 * q0).toFixed(1), +(100 * q1).toFixed(1)];
          if (d < lo) { lo = d; la = here; } if (d > hi) { hi = d; ha = here; }
          const r0 = overP(sp, s, B, B + M, L, { noOtMix: true }), r1 = overP(sp, s, B + da, B + M + dh, L, { noOtMix: true }), dl = Math.max(0, lvP(sp, s, B, B + M) - lvP(sp, s, B + da, B + M + dh)), f1 = Math.min(r1 - r0, p1 - p0 + dl); // (regulation's own move, and the whole move less its level end's own drop)
          if (f1 < fall) { fall = f1; fa = [...here, +(100 * r0).toFixed(1), +(100 * r1).toFixed(1), +(100 * dl).toFixed(1)]; } } } }
    return [lo > -0.25 && hi < 0.25 && fall > -0.08, { lo: +(100 * lo).toFixed(1), la, hi: +(100 * hi).toFixed(1), ha, fall: +(100 * fall).toFixed(1), fa }]; });
  T('…the lead-2 overconfidence of the first build is gone: the NBA, HOM up 2 with 0:30 left — 75%–88% (measured 79% from 0:25 to 0:40 on ESPN\'s play-by-play; the first build said 95%)', () => {
    const p = lgPick('nba', 30, 100, 102, { market: 'Moneyline', pick: 'HOM', team: 'HOM', counts: 'score' }).p; return [p >= 0.75 && p <= 0.88, p]; });
  S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
}

// ── §6 the ★ stop point carries the term ───────────────────────────────────────────────────────────────────────────────────────
{
  const OV = { market: 'Total Points', pick: 'Over 205.5', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a' };
  const rs = rec0({ pred: { ...rec.pred, team_picks: [OV] } }); F('tagBets')(rs.pred, NM, 'nba');
  const g = game(4, 3, 30, 94, 100); setGame(g); S.cur.preds = { pre: rs, live: null, half: null, live2: null }; S.cur.data = rs; fresh();
  T('§6 spGameAt marks its checkpoints (spAt) and foulGCut takes them — a stop point\'s moment is the panel\'s own price at that score and clock; a made-up game without it still takes none', () => {
    const gx = S.spGameAt(S.cur.game, 'nba', 47.2, 100, 106), x = S.foulGCut(gx, 'nba'), y = S.foulGCut({ ...gx, spAt: 0 }, 'nba');
    return [gx && gx.spAt === 1 && gx.madeUp === true && x && near(x.E, E6, 1e-6) && y === null, { gx: gx && [gx.period, gx.timeRemainingMinutes, gx.timeRemainingSeconds, gx.spAt], x }]; });
  T('…Over 205.5 at 3:30 with 94-100: each row of the stop point is where the panel\'s own price crosses 50% (at its count: under 55%; one point more: over 45%) — the first build\'s, worked out without the foul game, said "196 or fewer with 2:00", where the panel says 71%', () => {
    const R = S.genWhole(S.spGen(OV, false, rs)), rows = (R && R.rows) || [], out = [];
    for (const row of rows) for (const v of [row.v, row.v + 1]) { const a = Math.floor(v / 2) - 3, h = v - a, gg = game(4, row.x, 0, a, h); setGame(gg); fresh(); out.push([row.x, v, S.trackPick(OV, false, rs, S.cur.game, []).p]); }
    setGame(g);
    return [rows.length > 0 && out.every(([, , p], i) => (i % 2 ? p > 0.45 : p < 0.55)), { rows, out: out.map(([x, v, p]) => [x, v, +(100 * p).toFixed(1)]) }]; });
  S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
}

// ── §7 the games you left: never a lent game ────────────────────────────────────────────────────────────────────────────────────
{
  const X = game(4, 0, 48, 100, 104, { id: 111, possessionTeamId: H }), Y = game(2, 5, 0, 50, 48, { id: 222 }), preds = { pre: rec, live: null, half: null, live2: null };
  setGame(X); S.cur.preds = preds; S.cur.data = rec; fresh(); F('bpSee')(X);
  const onX = S.liveBase(rec, S.cur.game, {});
  setGame(Y); const lent = S.bglLend('nba:111', X, null, preds, rec, () => S.liveBase(rec, X, {})), bpL = S.bglLend('nba:111', X, null, preds, rec, () => S.bpCut(X, 'nba'));
  T('§7 a game you left (bglLend lends it while another is on screen): no possession cut (bp) — on screen it had one —; the foul game\'s table at its own read (the review of ffad282: the same as on screen)', () => [onX && onX.cs && onX.cs.bp && lent && !(lent.cs && lent.cs.bp) && !bpL && !!fgOf(lent) && !!fgOf(onX) && near(fgOf(lent).E, fgOf(onX).E, 1e-9), { on: onX && onX.cs && !!onX.cs.bp, lent: lent && lent.cs, bpL }]);
  // the chat: BOS at the line, Tatum to the locker room (1.66.0 (d)'s words), on game 501 — then 501 lent while 222 is on screen
  const C = load(['cur', 'view', 'settings', 'liveBase', 'trackPick', 'bglLend', '~chatMerge', '~csFeed', '~csLift', '~csPlayer', '~csMem'], SET);
  const TB = [{ id: 11, key: 'LAL', name: 'Lakers' }, { id: 22, key: 'BOS', name: 'Celtics' }], NOW = Date.now();
  const G5 = { id: 501, sport: 'nba', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 72, awayTeamId: 11, homeTeamId: 22, awayTeam: TB[0], homeTeam: TB[1], season: 2026, seasonType: 'regular', dateTime: new Date(NOW - 5400e3).toISOString() };
  const PL = (pid, teamId, first, last, pts, min) => ({ teamId, playerId: pid, player: { id: pid, firstName: first, lastName: last, displayName: `${first} ${last}`, teamId }, started: 1, didNotPlay: false, statValues: sv({ min: String(min), pts: String(pts), reb: '4', ast: '3', pf: '1' }) });
  const R5 = { sport: 'nba', at: NOW - 7200e3, label: 'LAL @ BOS', names: { a: ['LAL', 'Lakers'], h: ['BOS', 'Celtics'] }, frac: 1, fracRaw: 1, kind: 'pre',
    pred: { projected_points: { away: 110, home: 114 }, winner: { team: 'BOS', win_probability: 60 }, team_picks: [{ market: 'Total Points', pick: 'Over 220.5', team: 'game', counts: 'score', confidence: 62 }],
      player_props: [{ player: 'Jayson Tatum', market: 'Points', pick: 'over', line: '27.5', projection: 29, range_low: 22, range_high: 36, confidence: 64 }], player_projections: [{ player: 'Jayson Tatum', stats: { pts: 29 } }] } };
  Object.assign(C.cur, { sport: 'nba', key: 'nba:501', watch: { sport: 'nba', id: 501 }, game: G5, data: R5, preds: { pre: R5 }, liveBox: [PL(1, 22, 'Jayson', 'Tatum', 18, 26), PL(3, 11, 'LeBron', 'James', 20, 27)], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' }); C.view.open = true;
  const cm = (t, who, ago) => ({ id: `c${who}-${ago}-${t.length}`, plainText: t, createdAt: new Date(Date.now() - ago * 1000).toISOString(), user: { id: who } });
  try { C.csFeed('nba', 501, []); const M = C.csMem.get('nba:501'); if (M) M.scAt = NOW - 600e3; const m = C.chatMerge('nba:501', [], [cm('BOS at the line', 'u1', 20), cm('BOS shooting free throws', 'u2', 10), cm('Tatum to the locker room', 'u3', 30), cm('tatum headed to the locker room, limping', 'u4', 10)]); C.csFeed('nba', 501, m.fresh); } catch { /* a build without it */ }
  const lift0 = (() => { try { return C.csLift(R5, G5); } catch { return null; } })(), pl0 = (() => { try { return C.csPlayer('Jayson Tatum', R5, G5); } catch { return null; } })();
  Object.assign(C.cur, { key: 'nba:222', watch: { sport: 'nba', id: 222 }, game: { ...G5, id: 222 } });
  const liftL = C.bglLend('nba:501', G5, null, { pre: R5 }, R5, () => C.csLift(R5, G5)), plL = C.bglLend('nba:501', G5, null, { pre: R5 }, R5, () => C.csPlayer('Jayson Tatum', R5, G5));
  T('…nor the chat\'s lift on a side (csLift) or a player\'s chat cut (csPlayer) — on screen "BOS at the line" and "Tatum to the locker room" moved them', () => [lift0 && lift0.rows && lift0.rows.length && pl0 && liftL === null && plL === null, { on: [lift0 && lift0.rows && lift0.rows.length, pl0 && pl0.f], lent: [liftL, plL] }]);
  // football: KC can kneel it out (1.67.0 (e)'s game)
  const K = load(['cur', 'view', 'settings', 'liveBase', 'bglLend', 'fdLook', 'fdKneelCut', 'csLift'], SET);
  const TF = [{ id: 31, key: 'KC', name: 'Chiefs' }, { id: 32, key: 'DEN', name: 'Broncos' }];
  const NF = { id: 601, sport: 'nfl', status: 'inprogress', isClosed: false, period: 4, periodName: '4th', timeRemainingMinutes: 1, timeRemainingSeconds: 30, awayTeamScore: 24, homeTeamScore: 20, awayTeamId: 31, homeTeamId: 32, awayTeam: TF[0], homeTeam: TF[1], season: 2026, seasonType: 'regular', awayTimeoutsLeft: 1, homeTimeoutsLeft: 0, additionalInfo: { possessionTeamId: 31, down: 1, distanceToGo: 10, yardsToEndzone: 70 } };
  const RF = { sport: 'nfl', at: NOW - 7200e3, label: 'KC @ DEN', names: { a: ['KC', 'Chiefs'], h: ['DEN', 'Broncos'] }, frac: 1, fracRaw: 1, kind: 'pre', pred: { projected_points: { away: 24, home: 21 }, team_picks: [{ market: 'Total Points', pick: 'Over 44.5', team: 'game', counts: 'score', confidence: 60 }], player_props: [] } };
  Object.assign(K.cur, { sport: 'nfl', key: 'nfl:601', watch: { sport: 'nfl', id: 601 }, game: NF, data: RF, preds: { pre: RF }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [] }); K.view.open = true;
  try { K.fdLook(NF, 'nfl'); } catch { /* a build without it */ }
  const kn0 = (() => { try { return K.fdKneelCut(NF, 'nfl'); } catch { return null; } })();
  Object.assign(K.cur, { key: 'nfl:602', watch: { sport: 'nfl', id: 602 }, game: { ...NF, id: 602, period: 2, timeRemainingMinutes: 8 } });
  const knL = K.bglLend('nfl:601', NF, null, { pre: RF }, RF, () => K.fdKneelCut(NF, 'nfl')), bL = K.bglLend('nfl:601', NF, null, { pre: RF }, RF, () => K.liveBase(RF, NF, {}));
  T('…nor the kneel cut (fdKneelCut): "KC can kneel it out" cut the rests on screen; lent, the rests are its own — even with the moment it had on screen in the cut\'s memory', () => [kn0 && kn0.f < 1 && knL === null && bL && !(bL.cs && bL.cs.kn), { on: kn0, lent: knL, cs: bL && bL.cs }]);
  setGame(game(4, 0, 48, 100, 106)); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
}

// ── §8 the tickers: the foul game's held part stays, only the rest slides ──────────────────────────────────────────────────────
{
  const g = game(4, 0, 48, 100, 106); setGame(g); fresh();
  const st = S.trackPick(FAR, false, rec, S.cur.game, []), n = (st && st.nums) || {}, b = S.liveBase(rec, S.cur.game, {});
  T('§8 nums.kp: the part of the foul game\'s points the clock doesn\'t run down between two reads (liveBase\'s fgk — 1 − d ln E / d ln secs of it)', () => [b && b.fgk && n.kp > 1 && n.kp < E6 && near(n.kp, b.fgk.a + b.fgk.h, 1e-4), { kp: n.kp, fgk: b && b.fgk }]);
  T('…the Total tile\'s clock line and the card\'s hold it with what it has (data-h = have + kp) and slide only the rest (data-m = more − kp)', () => {
    const h = (S.ladTot(rec) || {}).html || '', m = /<span class="lt" data-s="48" data-h="([\d.]+)" data-m="([\d.]+)"/.exec(h); S.view.tab = 'team'; const c = /<span class="lt" data-s="48" data-h="([\d.]+)" data-m="([\d.]+)" data-k="count"/.exec(S.predHtml());
    return [m && c && near(+m[1], n.have + n.kp, 1e-3) && near(+m[2], n.more - n.kp, 1e-3) && near(+c[1], n.have + n.kp, 1e-3) && near(+c[2], n.more - n.kp, 1e-3), { tile: m && m.slice(1), card: c && c.slice(1), n: [n.have, n.more, n.kp] }]; });
  T('…so between two reads the number slides as a fresh read would say it — within 0.25 of one at every step (0:48 → 0:40, 1:40 → 1:20, 0:30 → 0:20, 1:00 → 0:45, 1:58 → 1:40); sliding it all, the first build ran 0.4–0.8 under and jumped back up at each read', () => {
    const out = [];
    for (const [s0, s1, M] of [[48, 40, 6], [100, 80, 6], [30, 20, 4], [60, 45, 9], [118, 100, 3]]) {
      setGame(game(4, Math.floor(s0 / 60), s0 % 60, 100, 100 + M)); fresh(); const a = S.trackPick(FAR, false, rec, S.cur.game, []).nums, kp = +a.kp || 0;
      setGame(game(4, Math.floor(s1 / 60), s1 % 60, 100, 100 + M)); fresh(); const f = S.trackPick(FAR, false, rec, S.cur.game, []).nums;
      out.push([s0, s1, M, +(S.tickAt(s0, a.have + kp, a.more - kp, s0 - s1).proj - (f.have + f.more)).toFixed(3)]); }
    return [out.every(x => Math.abs(x[3]) <= 0.25), out]; });
  const rp = rec0({ pred: { ...rec.pred, period_points: [['Q1', 28, 28.5], ['Q2', 28, 28.5], ['Q3', 28, 28.5], ['Q4', 28, 28.5]].map(([period, away, home]) => ({ period, away, home })) } });
  setGame(g); S.cur.preds = { pre: rp, live: null, half: null, live2: null }; S.cur.data = rp; fresh(); S.view.tab = 'players';
  T('…the Projections tab\'s Final (and the 4th, which ends regulation) the same: data-h with the held part, data-m the rest — the parts still add up to the Final', () => {
    const h = S.predHtml(), cells = [...h.matchAll(/<span class="lt" data-s="48" data-h="([\d.]+)" data-m="([\d.]+)"/g)].map(m => [+m[1], +m[2]]), ha = 100 + b.fgk.a, hh = 106 + b.fgk.h;
    const fa = cells.find(([x]) => near(x, ha, 1e-3)), fh = cells.find(([x]) => near(x, hh, 1e-3));
    return [fa && fh && near(fa[1], (b.ra - b.fgk.a), 1e-3) && near(fh[1], (b.rh - b.fgk.h), 1e-3), { cells: cells.slice(0, 8), want: [ha, hh, b.ra - b.fgk.a, b.rh - b.fgk.h] }]; });
  { const go = game(5, 0, 48, 112, 118); setGame(go); fresh(); S.cur.livePeriods = [[26, 27], [27, 26], [26, 27], [27, 26], [6, 12]].map(([a, hh], i) => ({ label: i < 4 ? ['1st', '2nd', '3rd', '4th'][i] : 'OT', awayTeamScore: a, homeTeamScore: hh }));
    const bo = S.liveBase(rp, S.cur.game, {});
    T('…and overtime\'s own column beside the Final holds the same part (its data-h = what overtime has come to + kp, its data-m the Final\'s), so the two still add up between reads', () => {
      const h = S.predHtml(), ot = [...h.matchAll(/<td class="otc"[^>]*>[^<]*<span class="lt" data-s="48" data-h="([\d.]+)" data-m="([\d.]+)"/g)].map(m => [+m[1], +m[2]]), fin = [...h.matchAll(/(\d+) › <span class="lt" data-s="48" data-h="([\d.]+)" data-m="([\d.]+)"/g)].map(m => [+m[1], +m[2], +m[3]]).filter(x => x[0] >= 100);
      const k = bo && bo.fgk ? [bo.fgk.a, bo.fgk.h] : [0, 0];
      return [ot.length === 2 && fin.length === 2 && k[0] > 0 && k[1] > 0 && near(ot[0][0], 6 + k[0], 1e-3) && near(ot[1][0], 12 + k[1], 1e-3) && near(ot[0][1], fin[0][2], 1e-3) && near(ot[1][1], fin[1][2], 1e-3) && near(fin[0][1] - fin[0][0], k[0], 1e-3), { ot, fin, k }]; });
    S.cur.livePeriods = []; }
  S.view.tab = 'team'; S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
}

// ── §9 the combos' score layer takes its variance ──────────────────────────────────────────────────────────────────────────────
{
  const g = game(4, 0, 48, 100, 106); setGame(g); fresh();
  const prep = (() => { try { return S.sgpPrep(rec, { recNow: rec, gameNow: S.cur.game, data: {}, liveG: true }); } catch { return null; } })();
  const vv = p => { const L = S.sgpScoreLayer({ prep: p, sport: 'nba', seed: 12345, nrm: new Map() }), N = L.reg[0].length; let m = 0, q = 0, md = 0, qd = 0; for (let i = 0; i < N; i++) { const t = L.reg[0][i] + L.reg[1][i], d = L.reg[1][i] - L.reg[0][i]; m += t; q += t * t; md += d; qd += d * d; } m /= N; md /= N; return { vt: q / N - m * m, vd: qd / N - md * md }; };
  T('§9 the combos\' score layer: sgpPrep keeps the foul game\'s extra variance (base.vx), and the draws of the last part carry it — the total\'s variance up by vx.tot, the margin\'s by vx.mar (within 5%)', () => {
    if (!prep || !prep.base || !prep.base.vx) return [false, { base: prep && prep.base }];
    const p2 = { ...prep, base: { ...prep.base } }; delete p2.base.vx; const a = vv(prep), z = vv(p2), dt = a.vt - z.vt, dd = a.vd - z.vd;
    return [Math.abs(dt / prep.base.vx.tot - 1) < 0.05 && Math.abs(dd / prep.base.vx.mar - 1) < 0.05, { dt, dd, vx: prep.base.vx }]; });
}

// ── §10 the path chart's back-fill carries the term ─────────────────────────────────────────────────────────────────────────────
{
  const g = game(4, 0, 48, 100, 106); setGame(g); fresh();
  const head = (() => { const z = S.trackPick(FAR, false, rec, S.cur.game, []).nums; return z.have + z.more; })(), none = (() => { const z = S.trackPick(FAR, false, rec, S.cur.game, [], { noEn: true }).nums; return z.have + z.more; })();
  T('§10 a back-filled moment of the path chart (ppFillPrice — 0:48 left, 100-106) is the head\'s own number then, foul game and all — the first build drew it without', () => {
    const p = S.ppFillPrice({ E: 47.2, a: 100, h: 106, x: 47.2, rec }, S.cur.game, 'nba');
    return [p && Math.abs(p[1] - head) <= 0.06 && p[1] > none + 2, { p, head, none }]; });
}

// ── §11 the Total tile's row ───────────────────────────────────────────────────────────────────────────────────────────────────
{
  const g = game(4, 0, 48, 100, 106); setGame(g); fresh();
  const L = S.ladTot(rec), h = (L && L.html) || '', row = (h.match(/<div class="lw lfg"[\s\S]*?<\/div>/) || [''])[0];
  T('(guard) §11 the Total tile in play: "Foul game: about +3.0 more points than the clock alone gives — HOM up 6 with 0:48 left (measured on 127 NBA games with a 6–8 point lead late)"', () =>
    [/Foul game: about \+3\.0 more points than the clock alone gives — HOM up 6 with 0:48 left \(measured on 127 NBA games with a 6–8 point lead late\)/.test(txt(row)) && near(E6, 3.026, 0.001), txt(row) || txt(h).slice(-300)]);
  T('(guard) …Real\'s own score and clock — not .nolog — its clock running with the LIVE line\'s (.gclk), the source in its title', () => [row && !/nolog/.test(row) && /<span class="gclk">0:48<\/span>/.test(row) && /ESPN's public play-by-play/.test(row) && /313 NBA games/.test(row), row.slice(0, 160)]);
  T('…its words: the range only ever shrinks (bandHold) — never "a little wider"; measured offline and kept as fixed figures, nothing asked of ESPN or anyone while you watch', () => {
    const tip = (/title="([^"]*)"/.exec(row) || [])[1] || '';
    return [/only ever shrinks/.test(tip) && !/a little wider/.test(tip) && /Measured offline/.test(tip) && /nothing is asked of ESPN or anyone while you watch/.test(tip), tip]; });
  { const gv = game(4, 0, 20, 104, 104); setGame(gv); fresh(); const z = txt(F('foulGHtml')(rec, S.cur.game, 'nba'));
    T('…level: "about +1.6 … — level with 0:20 left (measured on 31 NBA games level late)", a side each in its title — level\'s own ramp (the re-review: 1.9 on the shared one)', () => [/Foul game: about \+1\.6 more points than the clock alone gives — level with 0:20 left \(measured on 31 NBA games level late\)/.test(z) && near(E9('nba', 0, 20), 1.565, 0.001), z]); }
  const gc = { ...game(2, 0, 48, 70, 76), id: GID + 3, sport: 'ncaam', awayTeam: { id: A, key: 'VIS', name: 'Visitors' }, homeTeam: { id: H, key: 'HST', name: 'Hosts' } };
  const rc = rec0({ sport: 'ncaam', label: 'VIS @ HST', names: { a: ['VIS', 'Visitors'], h: ['HST', 'Hosts'] }, pred: { ...rec.pred, winner: { team: 'HST', win_probability: 55, projected_score: 'VIS 70 - HST 74' }, projected_points: { away: 70, home: 74 } } });
  S.cur.preds = { pre: rc, live: null, half: null, live2: null }; S.cur.data = rc; setGame(gc, S, 'ncaam');
  const hc = txt(F('foulGHtml')(rc, S.cur.game, 'ncaam'));
  T('…men\'s college by its own figures: "about +4.4 … HST up 6 … (measured on 178 men\'s college games with a 6–8 point lead late)"', () => [/Foul game: about \+4\.4 more points than the clock alone gives — HST up 6 with 0:48 left \(measured on 178 men's college games with a 6–8 point lead late\)/.test(hc) && near(E9('ncaam', 6, 48), 4.433, 0.001), hc]);
  S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
  const row2 = (mm, ss, a, hh, per = 4) => { setGame(game(per, mm, ss, a, hh)); fresh(); const z = S.ladTot(rec); return z ? z.html : ''; };
  T('(guard) …no row outside the window: 4:30 left, up 18, the 3rd quarter', () => [![row2(4, 30, 100, 106), row2(0, 48, 88, 106), row2(0, 48, 76, 82, 3)].some(z => /Foul game:/.test(z)), 'none']);
  { const rm = rec0({ mk: { v: S.MDL_V || 1, s: 'h', a: 112, h: 114 } }); S.cur.preds = { pre: rm, live: null, half: null, live2: null }; S.cur.data = rm; setGame(game(4, 0, 48, 100, 106)); fresh();
    const z = S.ladTot(rm), hz = (z && z.html) || '';
    T('(guard) …the scoring model\'s line between readings is like for like: the foul game alone never shows "scoring model now … under on track"', () => [hz && /Foul game:/.test(hz) === has('foulGCut') && !/scoring model now/.test(hz), txt(hz).slice(-260)]);
    S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec; }
  T('…(source) the block says where its figures come from: measured offline, once, on ESPN\'s public play-by-play, kept as constants — the script never reads them or asks anyone; and it reads, stores and sends nothing', () => {
    const i = SRC.indexOf('/* 1.70.0 (a) — the foul game'), j = SRC.indexOf("/** The Spread tile's foul trouble"), blk = i >= 0 && j > i ? SRC.slice(i, j) : '';
    return [blk.length > 2000 && /Measured offline, once/.test(blk) && /written down as constants: the script never reads ESPN's play-by-play, nor asks anyone for them, at any time/.test(blk) && !/realGet|GM_setValue|GM_xmlhttpRequest|askClaude|edgeSend|\bnote\(|noteOnce\(|\bgs\(|fetch\(/.test(blk), blk.length]; });
}

// ── §12 the re-review of 9e21c22: A — the leader's chance never falls as the clock runs (the margin's spread comes in from 10:00, so it never
//    grows as the clock runs); C — level's own ramp; E — a big lead's last seconds (the measured figures: ESPN's public play-by-play, offline) ──
{
  const AVG = { nba: 113, wnba: 83, ncaam: 72, ncaaw: 68 }, rL = {}, ML = { market: 'Moneyline', pick: 'HOM', team: 'HOM', counts: 'score' }, MLA = { ...ML, pick: 'AWY', team: 'AWY' };
  const recOf = (sp, lean) => (rL[`${sp}|${lean}`] ||= rec0({ sport: sp, pred: { ...rec.pred, projected_points: { away: AVG[sp] - lean / 2, home: AVG[sp] + lean / 2 } } }));
  const pickAt = (sp, s, a, h, t, lean) => { const r = recOf(sp, lean), g = { ...game(LG[sp][0], Math.floor(s / 60), s % 60, a, h), sport: sp }; setGame(g, S, sp); S.cur.preds = { pre: r, live: null, half: null, live2: null }; S.cur.data = r; fresh(); return S.trackPick(t, false, r, g, []); };
  const clocks = []; for (let s = 600; s > 300; s -= 5) clocks.push(s); for (let s = 300; s >= 1; s--) clocks.push(s);
  T('§12 (A) the margin\'s whole spread never grows as the clock runs — 10:00 to 0:01 at every second, leads from level to 17, every league (9e21c22: it grew from 4:00 to 2:00 as the foul game\'s variance came in faster than the clock\'s own went out)', () => {
    const bad = [];
    for (const sp of Object.keys(LG)) { const B = LG[sp][2];
      for (const M of [0, 1, 2, 3, 4, 6, 8, 10, 12, 14, 17]) { let prev = Infinity, k = 0, gone = 0; for (let s = 600; s >= 1; s--) { const z = pickAt(sp, s, B, B + M, SPR, 2), v = z && z.nums && z.nums.spread ? z.nums.spread.s : NaN;
        if (gone) { if (Number.isFinite(v)) { bad.push([sp, M, s, 'back after', gone]); break; } k++; continue; } // (once left to overtime, it stays left)
        if (!Number.isFinite(v) && M === 0 && s <= 75) { gone = s; k++; continue; } // (level in the last minute: the tracker leaves the margin to overtime once its level end takes the band's share — lvlNoBand; 1.70.1's measured level end has that from 0:30 in the NBA, 0:35 in women's college, 0:45 in men's college, where the normal's had it below 0:30) (1.70.3 (A): the overtime's margin as measured is wider — the NBA's 5.4 points from the tip, was 3.9 —, so a level end's share falls outside the band sooner: from 0:44 in the NBA and the WNBA, 0:53 in women's college, 1:03 in men's college — 5d23c56 (1.70.2) 0:30, 0:28, 0:35, 0:45 —; the last 1:15, was the last minute)
        if (!(v <= prev + 1e-9)) { bad.push([sp, M, s, +prev.toFixed(4), +v.toFixed(4)]); break; } prev = v; k++; } if (k < 570) bad.push([sp, M, 'only', k]); } }
    return [!bad.length, bad.slice(0, 6)]; });
  T('…the leader\'s chance never falls as the clock runs with no score — 10:00 to 5:00 every 5 s, then every second to 0:01; every lead from 1 to 19, either side ahead; every league; readings HOM +2, even and the side behind +6 (9e21c22: the NBA up 1 went 63.2% → 59.5% from 4:00 to 2:00; 240 one-second falls in the reviewer\'s probe)', () => {
    const bad = []; let n = 0;
    for (const sp of Object.keys(LG)) { const B = LG[sp][2];
      for (const [lean, hl] of [[2, 1], [2, 0], [0, 1], [-6, 1], [6, 0]]) for (const M of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 17, 19]) { let prev = -1;
        for (const s of clocks) { const p = hl ? pickAt(sp, s, B, B + M, ML, lean).p : pickAt(sp, s, B + M, B, MLA, lean).p; n++;
          if (!(p >= prev - 1e-9)) { bad.push([sp, `lean ${lean}`, hl ? 'HOM' : 'AWY', M, s, +(100 * prev).toFixed(3), +(100 * p).toFixed(3)]); break; } prev = p; } } }
    return [!bad.length, { prices: n, falls: bad.slice(0, 6) }]; });
  T('…the NBA, HOM up 1 with no score from 4:00 to 2:00 (reading HOM +2): the chance holds and rises — never down (9e21c22: 63.2 → 61.2 → 59.5)', () => {
    const at = s => pickAt('nba', s, 100, 101, ML, 2).p, p = [240, 180, 120, 60, 30].map(at);
    return [p.every((v, i) => !i || v >= p[i - 1] - 1e-9) && p[2] >= p[0], p.map(v => +(100 * v).toFixed(1))]; });
  const fx = (sp, M, s) => { const x = F('foulGOf')(sp, M, s); return x ? x.E : 0; };
  const avgE = (sp, Ms, ss) => { let t = 0, k = 0; for (const M of Ms) for (const s of ss) { t += fx(sp, M, s); k++; } return t / k; };
  const LVL = { nba: [2.52, 0.71], wnba: [1.42, 0.57], ncaam: [0.32, 0.29], ncaaw: [1.1, 0.59] }; // (level at 0:10–0:35 to regulation's end: 17, 15, 33 and 25 games)
  T('§12 (C) level has its own ramp: its extra at 0:10–0:35 is inside 2 standard errors of the measured in the NBA, the WNBA and women\'s college, and inside 2.5 in men\'s college (held there: a longer ramp moves E more than 0.75 a point of lead — the check that a point never lowers the total on track) — 9e21c22: the WNBA 2.7 against 1.4 ± 0.6, men\'s college 1.2 against 0.3 ± 0.3', () => {
    const r = Object.fromEntries(Object.keys(LVL).map(sp => { const e = avgE(sp, [0], [10, 15, 20, 25, 30, 35]), [m, se] = LVL[sp]; return [sp, [+e.toFixed(2), +((e - m) / se).toFixed(2)]]; }));
    return [['nba', 'wnba', 'ncaaw'].every(sp => Math.abs(r[sp][1]) <= 2) && Math.abs(r.ncaam[1]) <= 2.5, r]; });
  T('(guard) …and a lead of 1 always carries more than level, at every clock under 4:00 and every league (E(1) − E(0) > 0: the leader\'s chance by the lead keeps its order)', () => {
    let worst = Infinity, wat = null; for (const sp of Object.keys(LG)) for (let s = 1; s < 240; s++) { const d = fx(sp, 1, s) - fx(sp, 0, s); if (d < worst) { worst = d; wat = [sp, s]; } }
    return [worst > 0, { worst, wat }]; });
  const BIG = { nba: [-0.2, 0.3], ncaam: [0.7, 0.2] }; // (leads 9–12 at 0:15–0:20 to regulation's end)
  T('§12 (E) a big lead\'s last seconds: leads of 9–12 at 0:15–0:20 carry an extra inside 2 standard errors of the measured — the NBA −0.2 ± 0.3, men\'s college 0.7 ± 0.2 (9e21c22: 0.5 and 1.1)', () => {
    const r = Object.fromEntries(Object.keys(BIG).map(sp => { const e = avgE(sp, [9, 10, 11, 12], [15, 16, 17, 18, 19, 20]), [m, se] = BIG[sp]; return [sp, [+e.toFixed(2), +((e - m) / se).toFixed(2)]]; }));
    return [Object.values(r).every(([, z]) => Math.abs(z) <= 2), r]; });
  S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
}

// ── §13 (B, the re-review of de1c891) the late game's scoring shape: liveBase's rest spread over the clock by each league's measured shape
//    (hoopsG — the WNBA's and college's; the NBA's measured too and left out: priced with it, its totals were worse out of sample), from
//    2:00 to 8:00 the foul game to come (foulGF), the shape's part of the last 2:00 taken off — so nothing is counted twice —; the margin
//    the clock's own (commit 1's): the shape's extra a half each ──
{
  const REG = 2400, RS = { wnba: [1.215, 1.099, 1.028], ncaam: [1.261, 1.138, 1.082], ncaaw: [1.194, 1.108, 1.06] }; // (r at 2:00, 4:00 and 8:00 left — the measurement, written out here on its own)
  const G = F('hoopsG'), GF = F('foulGF');
  T('§13 hoopsG: the share of regulation\'s points still to come with s seconds left — r × s / regulation at the knots (r at 2:00: the WNBA 1.215, men\'s college 1.261, women\'s 1.194), rising every second from 0 at 0:00 to 1 at the start, straight between the knots; none for the NBA', () => {
    const bad = [];
    for (const [sp, r] of Object.entries(RS)) { [120, 240, 480].forEach((s, i) => { if (!near(G(sp, s), (r[i] * s) / REG, 1e-9)) bad.push([sp, s, G(sp, s)]); });
      if (G(sp, 0) !== 0 || G(sp, REG) !== 1) bad.push([sp, 'ends', G(sp, 0), G(sp, REG)]);
      for (let s = 0; s < REG; s++) if (!(G(sp, s + 1) > G(sp, s))) { bad.push([sp, 'falls', s]); break; } }
    return [!bad.length && G('nba', 120) === null, bad.slice(0, 6)]; });
  const R13 = {}, recOf = sp => (R13[sp] ||= rec0({ sport: sp, pred: { ...rec.pred, projected_points: LG[sp][1] } }));
  const at = (sp, per, s, a, h, o = {}, x = {}) => { const r = x.rec || recOf(sp), g = { ...game(per, Math.floor(s / 60), s % 60, a, h), sport: sp, ...(x.g || {}) }; setGame(x.screen || g, S, sp); S.cur.preds = { pre: r, live: null, half: null, live2: null }; S.cur.data = r; fresh();
    return { b: S.liveBase(r, g, o), b0: S.liveBase(r, g, { ...o, noEn: true }), r, g }; };
  const mar = b => (b ? b.rh - b.ra : NaN);
  { const { b, b0 } = at('wnba', 3, 180, 55, 57), f = 780 / REG;
    T('…the WNBA\'s 3rd quarter, 3:00 left (13:00 of regulation — past where the foul game to come comes in): the reading\'s rest × G(13:00) / its clock share (1.018), the margin as the clock has it; marked for the drift trigger (cs.hs), never for the live-chance check (no ch — the review of ffad282)', () =>
      [b && b0 && near(sum(b) / sum(b0), G('wnba', 780) / f, 1e-6) && near(G('wnba', 780) / f, 1.018, 1e-9) && near(mar(b), mar(b0), 1e-9) && b.hs === true && !fgOf(b) && b.cs && b.cs.hs === 1 && !b.cs.ch, { b: b && [b.ra, b.rh, b.cs], b0: b0 && [b0.ra, b0.rh] }]); }
  { const { b, b0 } = at('wnba', 4, 210, 74, 77), x = F('foulGOf')('wnba', 3, 210), Rl = sum(b0), R = (Rl * G('wnba', 210)) / (210 / REG), l1 = (G('wnba', 120) - 120 / REG) / G('wnba', 210), want = R - Rl + GF('wnba', 3, 210) - R * l1;
    T(`…the WNBA, HOM up 3 with 3:30 left: the total on track +${Number.isFinite(want) ? want.toFixed(2) : '?'} over the straight line — the shaped rest, and the foul game still to come (the lead at 2:00 spread from 3 by the walk measured) less the shape's own part of the last 2:00 —; the margin commit 1's own (its points from 4:00, the leader's share)`, () =>
      [b && b0 && x && near(sum(b) - sum(b0), want, 1e-6) && want > 1.5 && want < 4 && near(mar(b) - mar(b0), x.E * (2 * x.sh - 1), 1e-6), { d: b && b0 && sum(b) - sum(b0), want, dm: b && b0 && mar(b) - mar(b0), c1: x && x.E * (2 * x.sh - 1) }]); }
  { const { b, b0 } = at('ncaam', 2, 210, 60, 63), x = F('foulGOf')('ncaam', 3, 210);
    T('…men\'s college, HST up 3 with 3:30 left, the reading learnt from the game (glLearn): the total on track 2.5–4.5 points over the straight line, the margin exactly commit 1\'s — the level learnt by the shaped clock, each side\'s share by the clock alone (the shape moves the total, never the margin)', () =>
      [b && b0 && x && b.gl && sum(b) - sum(b0) > 2.5 && sum(b) - sum(b0) < 4.5 && near(mar(b) - mar(b0), x.E * (2 * x.sh - 1), 1e-9), { d: b && b0 && sum(b) - sum(b0), dm: b && b0 && mar(b) - mar(b0), c1: x && x.E * (2 * x.sh - 1), gl: b && b.gl }]); }
  { const { b, b0 } = at('wnba', 4, 60, 74, 78), x = F('foulGOf')('wnba', 4, 60);
    T('(guard) …inside 2:00 the total is commit 1\'s for a reading made before the game: the straight line and the measured foul game (the shape\'s part of those seconds taken off first) — the WNBA, HOM up 4 with 1:00 left', () =>
      [b && b0 && x && near(sum(b) - sum(b0), x.E, 1e-6) && near(mar(b) - mar(b0), x.E * (2 * x.sh - 1), 1e-6), { d: b && b0 && sum(b) - sum(b0), E: x && x.E }]); }
  { const { b, b0 } = at('wnba', 4, 360, 74, 78), tt = S.trackPick(TOT, false, recOf('wnba'), S.cur.game, []), t0 = S.trackPick(TOT, false, recOf('wnba'), S.cur.game, [], { noEn: true });
    T('…the WNBA, HOM up 4 with 6:00 left: the total on track up (+1.5 or more) and the margin untouched; every line it priced marked for the drift trigger (en) and the live-chance check (csm) — each priced again without', () =>
      [b && b0 && sum(b) - sum(b0) > 1.5 && near(mar(b), mar(b0), 1e-9) && tt && t0 && tt.nums.more - t0.nums.more > 1.5 && tt.en === true && tt.csm === true, { d: b && b0 && sum(b) - sum(b0), dm: b && b0 && mar(b) - mar(b0), en: tt && [tt.en, tt.csm] }]);
    const lin = (o, x = {}) => { const z = at('wnba', 4, 360, 74, 78, o, x); return !!z.b && !z.b.hs && !(z.b.cs && z.b.cs.hs) && near(sum(z.b), sum(z.b0), 1e-9); };
    const on13 = !!(b && b.hs) || !has('hoopsG');
    const shp = (o, x = {}) => { const z = at('wnba', 4, 360, 74, 78, o, x); return !!z.b && z.b.hs === true && !fgOf(z.b) && near(sum(z.b), (sum(z.b0) * G('wnba', 360)) / (360 / REG), 1e-6); };
    T('…the live-chance check\'s price (noCs) keeps the shape and leaves out the table\'s own move — the foul game to come (the review of ffad282: its record is the chance the cards show)', () => [shp({ noCs: true }), 'noCs at 6:00']);
    T('(guard) …never at a reading\'s own moment (noNote, nhlQuiet) or the drift trigger\'s price (noEn): the straight line', () => [on13 && lin({ noNote: true }) && (() => { const r = recOf('wnba'), g = { ...game(4, 6, 0, 74, 78), sport: 'wnba' }; setGame(g, S, 'wnba'); fresh(); const z = S.nhlQuiet(() => S.liveBase(r, g, {})); return !!z && !z.hs && near(sum(z), sum(S.liveBase(r, g, { noEn: true })), 1e-9); })(), 'noNote / noCs / nhlQuiet']);
    T('(guard) …never a made-up game (Wait for the drop\'s, a kick-off stand-in)', () => [on13 && lin({}, { g: { madeUp: true } }) && lin({}, { g: { kickoff: true } }), 'madeUp / kickoff']);
    T('…another game than the one on screen, a game the games you left lend, one off the panel\'s clock: each shaped at its own score and clock, the same as on screen (the review of ffad282)', () => {
      const g = { ...game(4, 6, 0, 74, 78), sport: 'wnba' }, r = recOf('wnba'), on = sum(b);
      const lent = (() => { setGame(g, S, 'wnba'); fresh(); const g2 = { ...g, id: GID + 9 }; return S.bglLend(`wnba:${GID + 9}`, g2, null, S.cur.preds, r, () => S.liveBase(r, S.cur.game, {})); })();
      const oth = at('wnba', 4, 360, 74, 78, {}, { g: { id: GID + 7 }, screen: g }).b, off = at('wnba', 4, 360, 74, 78, {}, { screen: { ...g, timeRemainingSeconds: 8 } }).b;
      return [[lent, oth, off].every(z => z && z.hs === true && near(sum(z), on, 1e-9)), { on, lent: lent && sum(lent), oth: oth && sum(oth), off: off && sum(off) }]; });
    T('…and a stop point\'s checkpoint (spGameAt\'s spAt: the panel\'s own price at that score and clock) takes it', () => {
      const g = { ...game(4, 6, 0, 74, 78), sport: 'wnba' }, r = recOf('wnba'); setGame(g, S, 'wnba'); fresh(); const gx = S.spGameAt(S.cur.game, 'wnba', 34, 74, 78), cp = gx ? S.liveBase(r, gx, {}) : null, c0 = gx ? S.liveBase(r, gx, { noEn: true }) : null;
      return [!!cp && cp.hs === true && sum(cp) - sum(c0) > 1.5, { gx: gx && [gx.period, gx.timeRemainingMinutes, gx.timeRemainingSeconds, gx.spAt], cp: cp && cp.cs }]; });
    T('(guard) …never in overtime (commit 1\'s own foul game there), at overtime next, or for a reading made late at this very score', () => {
      const o = at('wnba', 5, 180, 90, 94).b, x = at('wnba', 4, 0, 90, 90, {}, { g: { periodName: 'End 4th' } }).b;
      const rL = rec0({ sport: 'wnba', kind: 'live', frac: 180 / REG, fracRaw: 180 / REG, live: { away: 74, home: 78, pnum: 4, period: 4 }, pred: { ...rec.pred, projected_points: { away: 80, home: 85 } } }), y = at('wnba', 4, 180, 74, 78, {}, { rec: rL }).b;
      return [on13 && o && !o.hs && fgOf(o) && !fgOf(o).hs && x && !x.hs && y && !y.hs && !fgOf(y), { ot: o && o.cs, end: x && x.cs, late: y && y.cs }]; });
    T('(guard) …no Foul game row on the Total tile before 4:00 (its words are commit 1\'s window)', () => { at('wnba', 4, 360, 74, 78); const z = S.ladTot(recOf('wnba')); return [!/Foul game:/.test((z && z.html) || ''), 'none at 6:00']; });
  }
  T('(guard) …smooth in the clock: no score, a fresh read each second from 12:30 to 0:01 — no step of more than 0.3 between two seconds, at 2:00, at 8:00, where the foul game to come fades in and at the quarter\'s and the half\'s starts (the WNBA HOM up 4, men\'s college HST up 4)', () => {
    const bad = [];
    for (const [sp, P, B] of [['wnba', 4, 74], ['ncaam', 2, 62], ['ncaaw', 4, 58]]) { let prev = null;
      for (let s = 750; s >= 1; s--) { const pl = ({ wnba: 600, ncaam: 1200, ncaaw: 600 })[sp], per = s > pl ? P - 1 : P, sl = s > pl ? s - pl : s, z = at(sp, per, sl, B, B + 4).b, v = z ? z.ra + z.rh : NaN;
        if (!Number.isFinite(v)) { bad.push([sp, s, 'NaN']); break; } if (prev != null && Math.abs(v - prev) > 0.3) { bad.push([sp, s, +prev.toFixed(3), +v.toFixed(3)]); break; } prev = v; } }
    return [!bad.length, bad]; });
  T('(guard) …a point scored never lowers the total on track from 10:00 to 2:00 (B\'s range): every lead from level to 17, either side scoring, the WNBA, men\'s and women\'s college — and the leader\'s chance never falls as the lead grows (the first build\'s rule)', () => {
    let worst = Infinity, wat = null; const bad = [];
    for (const sp of ['wnba', 'ncaam', 'ncaaw']) { const B = LG[sp][2];
      for (const s of [590, 540, 480, 420, 360, 300, 240, 180, 150, 125]) { let prev = -1;
        for (let M = 0; M <= 17; M++) { const t0 = onTrack(sp, s, B, B + M), dA = onTrack(sp, s, B + 1, B + M) - t0, dH = onTrack(sp, s, B, B + M + 1) - t0;
          for (const [d, w] of [[dA, 'away +1'], [dH, 'home +1']]) if (!(d >= worst)) { worst = d; wat = [sp, s, M, w]; }
          if (M) { const p = lgPick(sp, s, B, B + M, { market: 'Moneyline', pick: 'HOM', team: 'HOM', counts: 'score' }).p; if (!(p >= prev - 1e-9)) bad.push([sp, s, M, prev, p]); prev = p; } } } }
    return [worst > 0.2 && !bad.length, { worst, wat, bad: bad.slice(0, 4) }]; });
  { const { b } = at('ncaam', 1, 300, 30, 32), r = recOf('ncaam'), q = (mk, pick) => S.trackPick({ market: mk, pick, team: 'game', counts: 'score' }, false, r, S.cur.game, []);
    const tt = q('Total Points', 'Over 140.5'), h1 = q('1st Half Total Points', 'Over 70.5'), h2 = q('2nd Half Total Points', 'Over 70.5');
    T('…the parts add up: men\'s college, 5:00 left in the 1st half — the 1st half\'s rest and the 2nd\'s, each by the shape (the 2nd\'s share G(20:00) / G(25:00) of the rest), are the whole game\'s', () =>
      [b && b.hs && tt && h1 && h2 && near(h1.nums.more + h2.nums.more, tt.nums.more, 1e-6) && near(h2.nums.more / tt.nums.more, G('ncaam', 1200) / G('ncaam', 1500), 1e-6), { tot: tt && tt.nums && tt.nums.more, h1: h1 && h1.nums && h1.nums.more, h2: h2 && h2.nums && h2.nums.more }]); }
  S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
}

// ── §14 the review of ffad282 (B): the windows, the background, the live-chance check, an in-game reading inside 2:00, level into 2:00 ──
{
  const REG = 2400, G = F('hoopsG'), R14 = {}, recOf = sp => (R14[sp] ||= rec0({ sport: sp, pred: { ...rec.pred, projected_points: LG[sp][1] } }));
  const g14 = (sp, per, s, a, h, x = {}) => ({ ...game(per, Math.floor(s / 60), s % 60, a, h), sport: sp, ...x });
  const put = (g, r, sp, clear = true) => { setGame(g, S, sp); S.cur.preds = { pre: r, live: null, half: null, live2: null }; S.cur.data = r; if (clear) fresh(); };
  const other = (sp, r) => put(g14(sp, 2, 900, 30, 30, { id: GID + 50 }), r, sp, false); // (another game on screen — bglLend then lends ours)
  { const sp = 'ncaam', r = recOf(sp), g = g14(sp, 2, 400, 55, 60); put(g, r, sp);
    const B = S.liveBase(r, g, {}), fg = fgOf(B), pf = fg ? fg.pa + fg.ph : 0, R = F('winRest')(r, g, sp, 'score');
    const want = R && B && B.hs ? ((R.more - pf) * (G(sp, 400) - G(sp, 100))) / G(sp, 400) : NaN; // (the stretch 6:40–1:40: the shaped part's share; the foul game's own points fall after it)
    const h = txt(F('winHtml')(r)), m = h.match(/(\d+)\+ points in all \(about ([\d.]+) expected/), st = h.match(/about HOM ([\d.]+) – AWY ([\d.]+)/);
    T('§14 a time window takes its share of the rest by the shape (the review of ffad282: by the clock\'s share it said 20.9, 19+): men\'s college read 70-74 before the game, 55-60 with 6:40 left — "Next 5 minutes" about 18.4 expected, 16+; who wins the stretch the same points', () =>
      [Number.isFinite(want) && near(want, 18.4, 0.05) && !!m && +m[2] === +want.toFixed(1) && +m[1] === Math.max(2, Math.round(want) - 2) && !!st && near(+st[1] + +st[2], want, 0.11), { want, m: m && m.slice(1), st: st && st.slice(1), more: R && R.more, pf }]);
    const g2 = g14(sp, 2, 300, 55, 60); put(g2, r, sp); const B2 = S.liveBase(r, g2, {}), f2 = fgOf(B2), R2 = F('winRest')(r, g2, sp, 'score'), w2 = R2 ? ((R2.more - (f2 ? f2.pa + f2.ph : 0)) * (G(sp, 300) - G(sp, 100))) / G(sp, 300) : NaN;
    const h2 = txt(F('winHtml')(r)), m2 = h2.match(/These 5 minutes[^]*?about ([\d.]+) expected · 0 so far/);
    T('§14 …a window under way: what is still to come in it by the shape too (5:00 left, the stretch to 1:40)', () => [!!m2 && near(+m2[1], w2, 0.051), { w2, m2: m2 && m2[1] }]);
    const HW = F('hoopsWin');
    T('§14 …a stretch that runs to the end gets the whole rest, the foul game\'s own points with it; a league with no shape (the NBA) the clock\'s own share', () =>
      [near(HW('ncaam', true, 10, 1.5, 240, 0), 10, 1e-9) && near(HW('ncaam', true, 10, -0.4, 100, 0), 10, 1e-9) && near(HW('nba', false, 10, 0, 400, 100), 7.5, 1e-9) && HW('ncaam', true, 10, 1.5, 400, 100) < 7.5, 'hoopsWin']); }
  { const sp = 'ncaam', r = recOf(sp), g = g14(sp, 2, 400, 55, 60), U = { market: 'Total Points', pick: 'Under 141.5', team: 'game', counts: 'score' };
    put(g, r, sp); const on = S.trackPick(U, false, r, S.cur.game, []);
    other(sp, r); const bg = S.bglLend(`${sp}:${GID}`, g, null, { pre: r, live: null, half: null, live2: null }, r, () => S.trackPick(U, false, r, S.cur.game, []));
    T('§14 a game priced in the background (the games list\'s legs and combos, the games you left — bglLend, another game on screen) is priced as on screen, at its own read: men\'s college Under 141.5 at 6:40, 55-60 (ffad282: 41.2% on screen, 62.5% in the list)', () =>
      [!!on && !!bg && near(on.p, bg.p, 1e-9) && near(on.nums.more, bg.nums.more, 1e-9) && on.p < 0.5, { on: on && on.p, bg: bg && bg.p }]); }
  T('§14 …continuous at 2:00 there: a lent game\'s total on track each second from 2:03 to 1:57, leads 0, 3, 6, 10 — falling, never more than 0.15 a second, and the same as on screen each second (the WNBA, men\'s and women\'s college)', () => {
    const bad = [];
    for (const sp of ['wnba', 'ncaam', 'ncaaw']) { const P = sp === 'ncaam' ? 2 : 4, B0 = LG[sp][2] + 8, r = recOf(sp);
      for (const M of [0, 3, 6, 10]) { let prev = null;
        for (let s = 123; s >= 117; s--) { const g = g14(sp, P, s, B0, B0 + M); put(g, r, sp); const b = S.liveBase(r, g, {}), on = sum(b);
          other(sp, r); const bl = S.bglLend(`${sp}:${GID}`, g, null, S.cur.preds, r, () => S.liveBase(r, S.cur.game, {})), bg = sum(bl);
          if (!near(on, bg, 1e-9) || !(bl && bl.hs)) bad.push([sp, M, s, 'screen / lent', on, bg]);
          if (prev != null && !(prev - bg >= -1e-9 && prev - bg < 0.15)) bad.push([sp, M, s, 'step', prev, bg]); prev = bg; } } }
    return [!bad.length, bad.slice(0, 4)]; });
  { const sp = 'wnba', r = recOf(sp), X = g14(sp, 4, 48, 80, 84, { id: 111, possessionTeamId: H }), preds = { pre: r, live: null, half: null, live2: null };
    put(X, r, sp); F('bpSee')(X); const onX = S.liveBase(r, S.cur.game, {});
    put(g14(sp, 2, 300, 40, 38, { id: 222 }), r, sp, false); const lent = S.bglLend(`${sp}:111`, X, null, preds, r, () => S.liveBase(r, X, {})), bpL = S.bglLend(`${sp}:111`, X, null, preds, r, () => S.bpCut(X, sp));
    T('§14 …but never bp — the ball is the screen\'s: the WNBA, HOM up 4 with its ball at 0:48 — on screen bp and the table, the same game lent while another is on screen the table alone, the same', () =>
      [!!(onX && onX.cs && onX.cs.bp && fgOf(onX)) && !!lent && !(lent.cs && lent.cs.bp) && !bpL && !!fgOf(lent) && near(fgOf(lent).E, fgOf(onX).E, 1e-9) && lent.hs === true, { on: onX && onX.cs, lent: lent && lent.cs, bpL }]); }
  { const sp = 'ncaam', r = recOf(sp), g = g14(sp, 2, 1199, 33, 36), U = { market: 'Total Points', pick: 'Under 141.5', team: 'game', counts: 'score' }; put(g, r, sp);
    const a = S.trackPick(U, false, r, S.cur.game, []), c = S.trackPick(U, false, r, S.cur.game, [], { noCs: true }), d = S.trackPick(U, false, r, S.cur.game, [], { noEn: true });
    T('§14 the live-chance check keeps the chance the card shows where only the shape moved it (the review of ffad282: men\'s college at the half, Under 141.5 — the card 41.0%, the check kept 53.4%): no csm, its noCs price the card\'s; the drift trigger still prices it without (en, noEn)', () =>
      [!!a && !!c && !!d && a.en === true && !a.csm && near(a.p, c.p, 1e-7) /* (1e-9 before 1.73.0's fix round, B-3: the overtime comes in from half-time on, and its own foul game — the table's, which noCs leaves out — is 5e-9 of this price) */ && d.p > a.p + 0.05, { card: a && a.p, noCs: c && c.p, noEn: d && d.p, csm: a && a.csm }]);
    const g1 = g14(sp, 2, 60, 66, 69); put(g1, r, sp); const t1 = S.trackPick(U, false, r, S.cur.game, []), b1 = S.liveBase(r, g1, { noCs: true }), l1 = S.liveBase(r, g1, { noEn: true });
    T('§14 …inside 2:00 the table\'s own move marks it (csm) and the check prices it with the shape alone: men\'s college, HST up 3 with 1:00 left', () =>
      [!!t1 && t1.csm === true && !!b1 && !!l1 && b1.hs === true && !fgOf(b1) && sum(b1) > sum(l1) + 0.1, { csm: t1 && t1.csm, noCs: b1 && sum(b1), lin: l1 && sum(l1) }]); }
  { const sp = 'wnba', f0 = 480 / REG, rL = rec0({ sport: sp, kind: 'live', frac: f0, fracRaw: f0, live: { away: 70, home: 72, pnum: 4, period: 4 }, pred: { ...rec.pred, projected_points: { away: 82, home: 86 } } });
    const g = g14(sp, 4, 60, 76, 80); put(g, rL, sp); const b = S.liveBase(rL, g, {}), b0 = S.liveBase(rL, g, { noEn: true }), x = F('foulGOf')(sp, 4, 60);
    T('§14 an in-game reading inside 2:00: its own straight line and the table on it, as 1.70.0 has it (the review of ffad282: lowered by about its moment\'s clock share over G there) — the WNBA, read at 8:00 left, HOM up 4 with 1:00 left', () =>
      [!!b && !!b0 && !!x && near(sum(b) - sum(b0), x.E, 1e-6), { d: b && b0 && sum(b) - sum(b0), E: x && x.E }]); }
  T('§14 a level game runs smoothly into 2:00 (the review of ffad282: men\'s college 2:05 → 2:00 fell 0.66 in 5 s, 0.22 in the last): no score, each second from 2:10 to 1:55 — falling, never more than 0.12 a second (the WNBA, men\'s and women\'s college)', () => {
    const bad = [];
    for (const sp of ['wnba', 'ncaam', 'ncaaw']) { const P = sp === 'ncaam' ? 2 : 4, B0 = LG[sp][2] + 8, r = recOf(sp); let prev = null;
      for (let s = 130; s >= 115; s--) { const g = g14(sp, P, s, B0, B0); put(g, r, sp); const v = sum(S.liveBase(r, g, {})); if (prev != null && !(prev - v >= 0 && prev - v < 0.12)) bad.push([sp, s, prev, v]); prev = v; } }
    return [!bad.length, bad.slice(0, 4)]; });
  { const sp = 'wnba', r = recOf(sp), g = g14(sp, 4, 360, 74, 78); put(g, r, sp); const on = S.liveBase(r, g, {}), gx = S.spGameAt(S.cur.game, sp, 34, 74, 78), cp = gx ? S.liveBase(r, gx, {}) : null;
    T('§14 (guard) …a stop point\'s checkpoint (spAt) is priced as the game itself at that score and clock (the WNBA, 6:00 left, 74-78)', () => [!!on && !!cp && on.hs === true && cp.hs === true && near(sum(cp), sum(on), 1e-9), { on: on && sum(on), cp: cp && sum(cp) }]); }
  S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
}

done();
