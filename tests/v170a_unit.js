// 1.70.0 (a) — the foul game in the live projection (the user, asked "Should I build foul-game pricing into the live projection for the last
// minute of basketball?": "Yes"). Shapes are Real's (as 1.68.0 (a)'s tests have them); the teams and numbers are made up:
//   1. in the window (the leader up 3–10, the last 2:00 whole, coming in from 4:00): liveBase adds the measured extra to each side's rest —
//      the total, the team totals and the spread priced with it, and their spread wider by its measured variance;
//   2. every guard: noNote, nhlQuiet, noEn, noCs, a made-up game, another game than the one on screen (and one the games you left lend),
//      the clock off the panel's moment, settled, overtime next, a lead out of range, an earlier period, a reading made late at this score;
//   3. no double count with bp's foul part (1.68.0 (a)): with the foul game on, the bonus adds nothing more;
//   4. smooth in the clock, never past the league's cap;
//   5. the Total tile's row in play — Real's data, not .nolog — and none outside the window.
//   node tests/v170a_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — every check not marked
//   "(guard)" fails on 1.69.0; a name the copy lacks makes its checks fail, never the file stop)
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

// ── the made-up games: AWY @ HOM (NBA), VIS @ HST (men's college) ──
const GID = 24911, A = 30, H = 18, NM = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, DT = new Date(Date.now() - 2.2 * 3600e3).toISOString();
const game = (per, mm, ss, a, h, x = {}) => ({ id: GID, sport: 'nba', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H,
  awayTeam: { id: A, key: 'AWY', name: 'Aways' }, homeTeam: { id: H, key: 'HOM', name: 'Homes' }, period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h,
  homeInBonus: false, awayInBonus: false, awayTimeoutsLeft: 2, homeTimeoutsLeft: 1, display: { isClutchTime: false }, ...x });
const rec0 = (x = {}) => ({ at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: 'nba', label: 'AWY @ HOM', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'HOM', win_probability: 55, projected_score: 'AWY 112 - HOM 114' }, projected_points: { away: 112, home: 114 },
    team_picks: [{ market: 'Moneyline', pick: 'HOM', team: 'HOM', counts: 'score', confidence: 55, reason: 'r', against: 'a' }], player_props: [], player_projections: [], poll_picks: [],
    period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }, ...x });
const NAMES = ['cur', 'view', 'settings', 'liveBase', 'trackPick', 'nhlQuiet', 'lgsSee', 'bpMem', 'bpCut', 'predHtml', 'tagBets', 'ladTot', 'otcOf', 'learnedSd', 'bglLend',
  'foulGOf', 'foulGCut', 'foulGHtml', 'FOULG', 'FOULG_KC', 'CBG_LATE', 'MDL_V'];
const SET = { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } };
const S = load(NAMES, SET);
const F = (n, X = S) => (typeof X[n] === 'function' ? X[n] : () => null);
const fresh = (X = S) => { try { X.bpMem.clear(); } catch { /* a build without it */ } };
const setGame = (g, X = S, sp = 'nba') => { Object.assign(X.cur, { sport: sp, key: `${sp}:${g.id}`, gameId: g.id, watch: { sport: sp, id: g.id }, game: g, gameAt: Date.now(), liveBox: [], boxAt: Date.now(), livePeriods: [], liveTeamBox: [], phase: 'done' }); };
const TOT = { market: 'Total Points', pick: 'Over 207.5', team: 'game', counts: 'score' }, SPR = { market: 'Spread', pick: 'HOM -5.5', team: 'HOM', counts: 'score' };
const HTT = { market: 'HOM Total Points', pick: 'Over 107.5', team: 'HOM', counts: 'score' }, ATT = { market: 'AWY Total Points', pick: 'Over 101.5', team: 'AWY', counts: 'score' };
const fgOf = b => (b && b.cs && b.cs.fg) || null, sum = b => (b ? b.ra + b.rh : NaN);
const rec = rec0(); S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec; F('tagBets')(rec.pred, NM, 'nba');
const lerp = (x0, x1, y0, y1, x) => y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);

// ── 1. in the window: HOM up 6 with 0:48 left ─────────────────────────────────────────────────────────────────────────────────
{
  const g = game(4, 0, 48, 100, 106); setGame(g); fresh();
  const b = S.liveBase(rec, S.cur.game, {}), b0 = S.liveBase(rec, S.cur.game, { noEn: true }), x = fgOf(b);
  const E6 = lerp(4, 7, 3.17, 2.97, 6), sh6 = lerp(4, 7, 0.55, 0.51, 6), vT6 = lerp(4, 7, 2.48, 4.6, 6), vM6 = lerp(4, 7, 1.75, 1.43, 6), vL6 = lerp(4, 7, 0.53, 0.22, 6), vR6 = lerp(4, 7, 0.72, 1.73, 6);
  T('HOM up 6 with 0:48 left: the rests carry the measured extra — +3.04 points (the NBA\'s 3–5 and 6–8 leads joined at 6), HOM\'s share 52%, marked cs.fg', () =>
    [x && near(sum(b) - sum(b0), E6, 1e-6) && near(b.rh - b0.rh, E6 * sh6, 1e-6) && near(b.ra - b0.ra, E6 * (1 - sh6), 1e-6) && x.side === 'h' && x.M === 6 && b.cs.ch === true, { fg: x, d: sum(b) - sum(b0) }]);
  T('…and the extra variance of what is still to come on liveBase\'s answer (vx): the total\'s, the margin\'s, the leader\'s and the trailer\'s, each its measured factor × the extra', () =>
    [b && b.vx && near(b.vx.tot, vT6 * E6, 1e-6) && near(b.vx.mar, vM6 * E6, 1e-6) && near(b.vx.h, vL6 * E6, 1e-6) && near(b.vx.a, vR6 * E6, 1e-6) && !(b0 && b0.vx), b && b.vx]);
  const st = t => S.trackPick(t, false, rec, S.cur.game, S.cur.liveBox), s0 = t => S.trackPick(t, false, rec, S.cur.game, S.cur.liveBox, { noEn: true });
  const tt = st(TOT), t0 = s0(TOT), sp = st(SPR), p0 = s0(SPR), ht = st(HTT), h0 = s0(HTT), at = st(ATT), a0 = s0(ATT);
  T('…the total: "expected ~6.8 more" (3.8 without it), Over 207.5 up from 80% to 89%, its spread √(s² + vx.tot)', () =>
    [tt && t0 && near(tt.nums.more - t0.nums.more, E6, 1e-6) && tt.p > t0.p + 0.05 && near(tt.nums.spread.s ** 2 - t0.nums.spread.s ** 2, b.vx.tot, 1e-6) && /expected ~6\.8 more/.test(tt.txt), { p: tt && tt.p, p0: t0 && t0.p, txt: tt && tt.txt, s: tt && tt.nums.spread, s0: t0 && t0.nums.spread }]);
  T('…each side\'s total: HOM\'s rest +1.59 with the leader\'s variance, AWY\'s +1.45 with the trailer\'s — both Overs priced higher', () =>
    [ht && h0 && at && a0 && near(ht.nums.more - h0.nums.more, E6 * sh6, 1e-6) && near(at.nums.more - a0.nums.more, E6 * (1 - sh6), 1e-6) && near(ht.nums.spread.s ** 2 - h0.nums.spread.s ** 2, b.vx.h, 1e-6) && near(at.nums.spread.s ** 2 - a0.nums.spread.s ** 2, b.vx.a, 1e-6) && ht.p > h0.p && at.p > a0.p, { h: [ht && ht.p, h0 && h0.p], a: [at && at.p, a0 && a0.p] }]);
  T('…the spread: HOM −5.5\'s margin moved by the leader\'s share less the trailer\'s, its spread √(s² + vx.mar) — wider, so the cover is less sure (63% → 60%)', () =>
    [sp && p0 && near(sp.nums.more - p0.nums.more, E6 * (2 * sh6 - 1), 1e-6) && near(sp.nums.spread.s ** 2 - p0.nums.spread.s ** 2, b.vx.mar, 1e-6) && sp.p < p0.p, { p: sp && sp.p, p0: p0 && p0.p, s: sp && sp.nums.spread, s0: p0 && p0.nums.spread }]);
  T('…every line it priced is marked for the drift trigger (en) and the live-chance check (csm) — each prices it again without', () => [[tt, sp, ht, at].every(z => z && z.en === true && z.csm === true), [tt, sp, ht, at].map(z => z && [z.en, z.csm])]);
  T('…the overtime chance on the Spread tile (otcOf) carries the margin\'s extra variance', () => {
    const o = S.otcOf(rec, S.cur.game, 'nba'), s5 = S.learnedSd('nba', 'mar', 0.5), sd0 = Math.sqrt((s5 / Math.SQRT1_2) ** 2 * Math.max(0.0008, b.fNow));
    return [o && near(o.sd ** 2, sd0 ** 2 + b.vx.mar, 1e-6), { sd: o && o.sd, sd0 }]; });
  // an overtime's last minutes: the same table
  const go = game(5, 0, 48, 112, 118); setGame(go); fresh(); const bo = S.liveBase(rec, S.cur.game, {}), bo0 = S.liveBase(rec, S.cur.game, { noEn: true });
  T('…in an overtime\'s last minutes too (the same table: 72 overtime periods measured, 2.76 points against 2.91)', () => [fgOf(bo) && near(sum(bo) - sum(bo0), E6, 1e-6), { fg: fgOf(bo) }]);
}

// ── 2. the guards ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const g = game(4, 0, 48, 100, 106); setGame(g); fresh();
  const b1 = S.liveBase(rec, S.cur.game, {}), none = b => !!b && !fgOf(b) && !b.vx, on1 = !!fgOf(b1) || !has('foulGCut'); // (a guard: on where the term is, and holds on a copy without it)
  T('(guard) …never at a reading\'s own moment: noNote, nhlQuiet', () => [on1 && none(S.liveBase(rec, S.cur.game, { noNote: true })) && none(S.nhlQuiet(() => S.liveBase(rec, S.cur.game, {}))), 'noNote / nhlQuiet']);
  T('(guard) …never in the drift trigger\'s price (noEn) or the live-chance check\'s (noCs)', () => [on1 && none(S.liveBase(rec, S.cur.game, { noEn: true })) && none(S.liveBase(rec, S.cur.game, { noCs: true })), 'noEn / noCs']);
  T('(guard) …never a made-up game (Wait for the drop\'s, a kick-off stand-in)', () => [on1 && none(S.liveBase(rec, { ...g, madeUp: true }, {})) && none(S.liveBase(rec, { ...g, kickoff: true }, {})), 'madeUp / kickoff']);
  T('(guard) …never another game than the one on screen', () => [on1 && none(S.liveBase(rec, { ...g, id: GID + 7 }, {})), 'another id']);
  T('…never a game the games you left lend (bglLend swaps cur.game, never cur.watch — csNow alone would take it as the game on screen)', () => {
    const g2 = { ...g, id: GID + 9 }, b = S.bglLend(`nba:${GID + 9}`, g2, null, S.cur.preds, rec, () => S.liveBase(rec, S.cur.game, {}));
    return [on1 && none(b) && typeof S.foulGCut === 'function', { lent: b && b.cs }]; });
  T('(guard) …the panel\'s own moment of it: a game 8 s off the clock on screen (a box\'s, a checkpoint\'s) takes none', () => [on1 && none(S.liveBase(rec, { ...g, timeRemainingSeconds: 40 }, {})), '0:40 against 0:48']);
  const sp = (mm, ss, a, h, x = {}) => { const gg = game(4, mm, ss, a, h, x); setGame(gg); fresh(); return S.liveBase(rec, S.cur.game, {}); };
  T('(guard) …settled (the final) and overtime next (level at the end of regulation) take none', () => [none(sp(0, 0, 100, 106, { status: 'closed', isClosed: true, periodName: 'Final' })) !== false && none(sp(0, 0, 106, 106, { periodName: 'End 4th' })) !== false, 'final / End 4th']);
  T('(guard) …a lead out of 3–10 (2 and 11) takes none; 3 and 10 do', () => [none(sp(0, 48, 104, 106)) && none(sp(0, 48, 95, 106)) && !!fgOf(sp(0, 48, 103, 106)) === has('foulGCut') && !!fgOf(sp(0, 48, 96, 106)) === has('foulGCut'), 'leads 2, 11, 3, 10']);
  T('(guard) …outside the window (4:30 left) and in an earlier period (the 3rd\'s last minute) — none, and the lines priced as without it', () => {
    const b = sp(4, 30, 100, 106), t = S.trackPick(TOT, false, rec, S.cur.game, S.cur.liveBox), t0 = S.trackPick(TOT, false, rec, S.cur.game, S.cur.liveBox, { noEn: true });
    const g3 = game(3, 0, 48, 76, 82); setGame(g3); fresh(); const b3 = S.liveBase(rec, S.cur.game, {});
    return [none(b) && t && t0 && t.p === t0.p && none(b3), { p: t && t.p, p0: t0 && t0.p }]; });
  // a reading made late at this very score: its rest is its own end game
  const gl = game(4, 0, 48, 100, 106); setGame(gl); fresh();
  const rL = rec0({ kind: 'live', frac: 48 / 2880, fracRaw: 48 / 2880, live: { away: 100, home: 106, pnum: 4, period: 4 }, pred: { ...rec.pred, projected_points: { away: 103, home: 110 } } });
  T('(guard) …a reading made late at this very score keeps its own rest', () => [none(S.liveBase(rL, S.cur.game, {})), 'same score']);
  const gm = game(4, 0, 40, 100, 107); setGame(gm); fresh();
  T('…and once the score has moved since it, the foul game is added (its rest is the plain rate again)', () => [!!fgOf(S.liveBase(rL, S.cur.game, {})), fgOf(S.liveBase(rL, S.cur.game, {}))]);
}

// ── 3. no double count with bp's foul part ────────────────────────────────────────────────────────────────────────────────────
{
  const at = (a, h, bonus) => { const g = game(4, 0, 20, a, h, bonus ? { homeInBonus: true } : {}); setGame(g); fresh(); F('lgsSee')({ ...g, possessionTeamId: H }); return S.liveBase(rec, S.cur.game, {}); };
  const yb = at(100, 104, true), nb = at(100, 104, false), y1 = at(101, 102, true), n1 = at(101, 102, false);
  T('HOM up 4 with the ball and in the bonus at 0:20: bp\'s free throws are the foul game\'s (cs.bp.fg) — the bonus adds nothing more to the total, and the ball still moves the margin', () =>
    [yb && nb && fgOf(yb) && yb.cs.bp && yb.cs.bp.fg === 1 && yb.cs.bp.foul === true && near(sum(yb), sum(nb), 1e-9) && yb.rh - yb.ra > nb.rh - nb.ra - 1e-9 && yb.cs.bp.fa < 1 && yb.cs.bp.fh > 1, { bonus: yb && yb.cs, none: nb && nb.cs, tot: [sum(yb), sum(nb)] }]);
  T('(guard) …up 1 (no foul game) the bonus still adds bp\'s own free throws, as 1.68.0 (a) has it', () => [y1 && n1 && !fgOf(y1) && y1.cs && y1.cs.bp && y1.cs.bp.foul === true && !y1.cs.bp.fg && sum(y1) > sum(n1), { tot: [sum(y1), sum(n1)] }]);
  { const g = game(4, 0, 20, 100, 104, { homeInBonus: true }); setGame(g); fresh(); F('lgsSee')({ ...g, possessionTeamId: H }); S.view.tab = 'team';
    T('…and the Winner tile says so: "HOM ball · up 4 · 0:20 — … · fouled — two shots, priced in the total"', () => { const h = txt(S.predHtml()); const m = /HOM ball · up 4 · 0:20 — HOM \d+% \(with AWY's ball: \d+%\) · fouled — two shots, priced in the total/.exec(h); return [!!m && !!fgOf(S.liveBase(rec, S.cur.game, {})), m ? m[0] : h.slice(0, 400)]; }); }
}

// ── 4. smooth in the clock, never past the cap ────────────────────────────────────────────────────────────────────────────────
{
  T('foulGOf: 0 from 4:00 up, coming in straight to 2:00, flat to KC s a point of lead, then down to 0 at 0:00 — continuous: a hundredth of a second never moves it by more than the ramp\'s own slope allows (any lead 3–10, any league)', () => {
    if (typeof S.foulGOf !== 'function') return [false, 'no foulGOf'];
    let worst = 0, ok = true, slope = 0;
    for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw']) for (let M = 3; M <= 10; M++) { let prev = 0; slope = Math.max(slope, Math.max(...S.FOULG[sp].A) / (S.FOULG_KC * 3), Math.max(...S.FOULG[sp].A) / S.CBG_LATE);
      for (let i = 30000; i >= 1; i--) { const s = i / 100, x = S.foulGOf(sp, M, s), e = x ? x.E : 0; if (s >= 240 && e > 0) ok = false; worst = Math.max(worst, Math.abs(e - prev)); prev = e; }
      if (prev > 0.01) ok = false; }
    return [ok && worst <= slope * 0.01 + 1e-9 && worst < 0.003, { worst, slope }]; });
  T('…through liveBase: HOM up 6 from 3:59 to 0:01, a fresh read each second — the extra on the rests moves by under 0.1 a second, rises to its whole size by 2:00 and is gone by 0:00', () => {
    const seq = []; for (let s = 239; s >= 1; s--) { const g = game(4, Math.floor(s / 60), s % 60, 100, 106); setGame(g); fresh(); const b = S.liveBase(rec, S.cur.game, {}), b0 = S.liveBase(rec, S.cur.game, { noEn: true }); seq.push(sum(b) - sum(b0)); }
    const st = Math.max(...seq.slice(1).map((v, i) => Math.abs(v - seq[i]))), at120 = seq[239 - 120], at1 = seq[seq.length - 1];
    return [seq.every(Number.isFinite) && st < 0.1 && seq[0] < 0.05 && at120 > 3 && at1 < 0.2, { step: st, first: seq[0], at120, at1 }]; });
  T('…never more than the league\'s cap (the largest bucket\'s size + 2 standard errors): NBA 4, WNBA 3.9, men\'s 6.1, women\'s 4.6', () => {
    if (typeof S.foulGOf !== 'function') return [false, 'no foulGOf'];
    let ok = true; for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw']) for (let M = 3; M <= 10; M++) for (let s = 1; s < 240; s += 7) { const x = S.foulGOf(sp, M, s); if (x && x.E > S.FOULG[sp].cap + 1e-12) ok = false; }
    return [ok && S.FOULG.nba.cap === 4 && S.FOULG.wnba.cap === 3.9 && S.FOULG.ncaam.cap === 6.1 && S.FOULG.ncaaw.cap === 4.6, S.FOULG && Object.fromEntries(Object.entries(S.FOULG).map(([k, v]) => [k, v.cap]))]; });
  T('…and the cap binds: a copy with the NBA\'s cap at 1 adds 1 point at 0:48 up 6, not 3.04', () => {
    const S2 = load(NAMES, SET, { src: SRC.replace("cap: 4, who: 'NBA'", "cap: 1, who: 'NBA'") }), r2 = rec0(); S2.cur.preds = { pre: r2, live: null, half: null, live2: null }; S2.cur.data = r2;
    setGame(game(4, 0, 48, 100, 106), S2); const b = S2.liveBase(r2, S2.cur.game, {}), b0 = S2.liveBase(r2, S2.cur.game, { noEn: true });
    return [fgOf(b) && near(sum(b) - sum(b0), 1, 1e-9), { d: sum(b) - sum(b0) }]; });
}

// ── 5. the Total tile's row ──────────────────────────────────────────────────────────────────────────────────────────────────
{
  const g = game(4, 0, 48, 100, 106); setGame(g); fresh();
  const L = S.ladTot(rec), h = (L && L.html) || '', row = (h.match(/<div class="lw lfg"[\s\S]*?<\/div>/) || [''])[0];
  T('the Total tile in play: "Foul game: about +3.0 more points than the clock alone gives — HOM up 6 with 0:48 left (measured on 127 NBA games with a 6–8 point lead late)"', () =>
    [/Foul game: about \+3\.0 more points than the clock alone gives — HOM up 6 with 0:48 left \(measured on 127 NBA games with a 6–8 point lead late\)/.test(txt(row)), txt(row) || txt(h).slice(-300)]);
  T('…Real\'s own score and clock — not .nolog — its clock running with the LIVE line\'s (.gclk), the source in its title', () => [row && !/nolog/.test(row) && /<span class="gclk">0:48<\/span>/.test(row) && /ESPN's public play-by-play/.test(row) && /313 NBA games/.test(row), row.slice(0, 160)]);
  const gc = { ...game(2, 0, 48, 70, 76), id: GID + 3, sport: 'ncaam', awayTeam: { id: A, key: 'VIS', name: 'Visitors' }, homeTeam: { id: H, key: 'HST', name: 'Hosts' } };
  const rc = rec0({ sport: 'ncaam', label: 'VIS @ HST', names: { a: ['VIS', 'Visitors'], h: ['HST', 'Hosts'] }, pred: { ...rec.pred, winner: { team: 'HST', win_probability: 55, projected_score: 'VIS 70 - HST 74' }, projected_points: { away: 70, home: 74 } } });
  S.cur.preds = { pre: rc, live: null, half: null, live2: null }; S.cur.data = rc; setGame(gc, S, 'ncaam');
  const hc = txt(F('foulGHtml')(rc, S.cur.game, 'ncaam'));
  T('…men\'s college by its own figures: "about +4.7 … HST up 6 … (measured on 178 men\'s college games with a 6–8 point lead late)"', () => [/Foul game: about \+4\.7 more points than the clock alone gives — HST up 6 with 0:48 left \(measured on 178 men's college games with a 6–8 point lead late\)/.test(hc), hc]);
  S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec;
  const row2 = (mm, ss, a, hh, per = 4) => { setGame(game(per, mm, ss, a, hh)); fresh(); const z = S.ladTot(rec); return z ? z.html : ''; };
  T('(guard) …no row outside the window: 4:30 left, up 12, level, the 3rd quarter', () => [![row2(4, 30, 100, 106), row2(0, 48, 94, 106), row2(0, 48, 106, 106), row2(0, 48, 76, 82, 3)].some(z => /Foul game:/.test(z)), 'none']);
  { const rm = rec0({ mk: { v: S.MDL_V || 1, s: 'h', a: 112, h: 114 } }); S.cur.preds = { pre: rm, live: null, half: null, live2: null }; S.cur.data = rm; setGame(game(4, 0, 48, 100, 106)); fresh();
    const z = S.ladTot(rm), hz = (z && z.html) || '';
    T('(guard) …the scoring model\'s line between readings is like for like: with the model\'s inputs those of the reading, the foul game alone never shows "scoring model now … under on track"', () => [hz && /Foul game:/.test(hz) === has('foulGCut') && !/scoring model now/.test(hz), txt(hz).slice(-260)]);
    S.cur.preds = { pre: rec, live: null, half: null, live2: null }; S.cur.data = rec; }
  T('(source) the foul game\'s block reads, stores and sends nothing — no request, no Claude call, no storage, no problem-log line', () => {
    const i = SRC.indexOf('/* 1.70.0 (a) — the foul game'), j = SRC.indexOf("/** The Spread tile's foul trouble"), blk = i >= 0 && j > i ? SRC.slice(i, j) : '';
    return [blk.length > 2000 && !/realGet|GM_setValue|GM_xmlhttpRequest|askClaude|edgeSend|\bnote\(|noteOnce\(|\bgs\(|fetch\(/.test(blk), blk.length]; });
}

done();
