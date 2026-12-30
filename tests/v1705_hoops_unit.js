// 1.70.5 (hoops) — basketball's live projection and pre-game margin, tuned on the tuning games (Real's own feeds and boxes, offline):
//   §1 what ships, and only that: no pace learning, no overtime change, glLearn and hoopsModel's overtime as 1.70.4's.
//   §2 garbage time in men's and women's college (gtHoops): a rout late — its rest slower, the side behind closing part of the lead;
//      nothing in a close game, early, for the drift trigger's price or in the NBA.
//   §3 the NBA as 1.70.4 to the last digit: liveBase and the tracker on a rout and a close game, hoopsModel before the tip.
//   §4 the pre-game margin's scale (HOOPS_PRE) on the sides' net ratings in men's college; the NBA's and women's as before.
//   §5 other sports untouched: the NHL's, soccer's and the NFL's liveBase the same as 1.70.4 to the last digit.
//   §6 the words: st.gl names what moved the rest — 'learn' (glLearn), 'gt' (garbage time alone) or 'both' — and Wait for the drop says
//      "slowed for garbage time" where garbage time alone moved it, never "learnt from the game so far".
//   node tests/v1705_hoops_unit.js   (RP_FILE=<another copy> runs it against that copy — every check not marked "(guard)" fails on 1.70.4)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
require('./_script').always.noOti = 1; // (the NBA's overtime counted once in its totals is tests/lab_ot_once_unit.js's; the NBA is a guard here)
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE && !opts.src ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const near = (x, y, e = 1e-9) => Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= e;
const OLD = gitShow('0833cce'); // (1.70.4 on main)

const A = 30, H = 18, NM = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, DT = new Date(Date.now() - 2 * 3600e3).toISOString();
const game = (sport, per, mm, ss, a, h, x = {}) => ({ id: 7705, sport, season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H,
  awayTeam: { id: A, key: 'AWY', name: 'Aways' }, homeTeam: { id: H, key: 'HOM', name: 'Homes' }, period: per, periodName: String(per), timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h,
  homeInBonus: false, awayInBonus: false, display: { isClutchTime: false }, ...x });
const rec0 = (sport, pa, ph, x = {}) => ({ at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport, label: 'AWY @ HOM', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  pred: { summary: 's', winner: { team: 'HOM', win_probability: 55 }, projected_points: { away: pa, home: ph }, team_picks: [], player_props: [], player_projections: [], poll_picks: [],
    period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }, ...x });
const NAMES = ['cur', 'liveBase', 'hoopsModel', 'GT_HOOPS', 'HOOPS_PRE', 'gtHoops', 'ANCH', 'GL_SAY', 'trackPick', 'scalpHtml', 'tagBets'];
const SET = { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } };
const S = load(NAMES, SET), N = load(NAMES, SET, { noSoc: 1, noFb: 1, src: require('./_xs').noMarK(SRC) }); // (N: soccer's and football's own clocks and the measured widths taken out — tests/_soc.js, _fbc.js, _xs.js —, for §5's guards)
const O = OLD ? load(['cur', 'liveBase', 'hoopsModel', 'trackPick', 'tagBets'], SET, { src: OLD }) : null;
const on = (X, sport, g, rec) => { Object.assign(X.cur, { sport, key: `${sport}:${g.id}`, gameId: g.id, watch: { sport, id: g.id }, game: g, gameAt: Date.now(), liveBox: [], boxAt: Date.now(), livePeriods: [], liveTeamBox: [], liveInjuries: [], phase: 'done', preds: { pre: rec }, data: rec }); };
const rest = b => (b ? b.ra + b.rh : NaN);
const base = (X, sport, g, rec, o = {}) => { on(X, sport, g, rec); return X.liveBase(rec, g, o); };
const pick = { market: 'Total Points', pick: 'Under 215.5', team: 'game', counts: 'score', confidence: 75, reason: '' };
const stOf = (X, sport, g, rec, pk = pick) => { const r = JSON.parse(JSON.stringify(rec)); r.pred.team_picks = [{ ...pk }]; try { X.tagBets(r.pred, NM, sport); } catch {} on(X, sport, g, r); return X.trackPick(r.pred.team_picks[0], false, r, g, []); };
// an in-game women's college reading made in the rout 10 s of play ago, at this very score: glLearn has nothing to learn (GL_MOVED), garbage time moves on
const recIn = () => rec0('ncaaw', 52, 86, { kind: 'live', frac: 370 / 2400, fracRaw: 370 / 2400, live: { away: 40, home: 72 } }), gIn = () => game('ncaaw', 4, 6, 0, 40, 72);

// ── §1 what ships ──
{
  T('(guard) §1 no pace learning and no overtime change in the script (HP_LEARN, hpLearn, hp0, HOOPS_OTP, noLvl)', () => [!/\bHP_LEARN\b|\bhpLearn\b|\bhp0\b|\bHOOPS_OTP\b|\bnoLvl\b/.test(SRC), (SRC.match(/\bHP_LEARN\b|\bhpLearn\b|\bhp0\b|\bHOOPS_OTP\b|\bnoLvl\b/g) || []).slice(0, 5)]);
  T('§1 no NBA entry in GT_HOOPS', () => [!!S.GT_HOOPS && !S.GT_HOOPS.nba && !S.GT_HOOPS.wnba && !!S.GT_HOOPS.ncaam && !!S.GT_HOOPS.ncaaw, S.GT_HOOPS]);
  if (!OLD) noHistory(check, '0833cce', '§1 glLearn and hoopsModel\'s overtime lines against 1.70.4');
  else {
    const body = (src, from) => { const i = src.indexOf(from); return i < 0 ? null : src.slice(i, src.indexOf('\n  }\n', i)); };
    // (1.79.0, the owner's ruling 4: college's learning step refitted in the anchored form — GL_LEARN's 400 / 60 points are gone, the weights are
    //  ANCH.tot's `rest`; tests/v1790m2_unit.js holds the form. What stays of this check: only the two college leagues learn)
    T('§1 college alone learns its rest from the game: ANCH.tot has a `rest` for men\'s and women\'s college, none for the NBA or the WNBA; GL_LEARN is gone', () => { const a = S.ANCH && S.ANCH.tot; return [!!a && !!a.ncaam.rest && !!a.ncaaw.rest && !a.nba.rest && !a.wnba.rest && !/\n  const GL_LEARN = /.test(SRC), a]; });
    // (1.79.0: the regulation step's own line — hoopsRest( … ) — left out: it reads the box now)
    T('(guard) §1 hoopsModel\'s overtime lines word for word 1.70.4\'s', () => { const ls = s => s.split('\n').filter(x => /out\.pre\.final = |const ra = \(left \* expA|pre: \{ a: expA, h: expH, T, otPts/.test(x) && !/\bgrid: true\b/.test(x)); /* (the 1.70.5 merge: football's gridModel writes its own `pre: { a: expA, h: expH, T, otPts, …` beside `grid: true` — not hoopsModel's) */ const a = ls(SRC), b = ls(OLD); return [a.length >= 3 && JSON.stringify(a) === JSON.stringify(b), a.length]; });
  }
}

// ── §2 garbage time, college ──
for (const sp of ['ncaam', 'ncaaw']) {
  const rec = rec0(sp, 70, 72), P = sp === 'ncaam' ? [2, 6, 0] : [4, 6, 0];
  const rout = game(sp, ...P, 40, 72), close = game(sp, ...P, 55, 58);
  const bR = base(S, sp, rout, rec), bR0 = base(S, sp, rout, rec, { noLearn: true }), bC = base(S, sp, close, rec);
  T(`§2 ${sp}: a 32-point rout with 6:00 left — its rest slower (${bR && bR.gl && JSON.stringify(bR.gl.gt)})`, () => [bR.gl && bR.gl.gt && bR.gl.gt.f < 1 && bR.gl.gt.x > 0 && bR.gl.why === 'both', bR.gl]);
  T(`§2 ${sp}: …the side behind closing part of it (the leader's share of the rest down)`, () => { const g = bR.gl; return [!!(g && g.gt && g.gt.dm > 0) && bR.rh / rest(bR) < g.rh / (g.ra + g.rh) - 1e-6, [bR.ra, bR.rh, g && g.ra, g && g.rh]]; });
  T(`(guard) §2 ${sp}: a close game — nothing`, () => [!(bC.gl && bC.gl.gt), bC.gl]);
  T(`(guard) §2 ${sp}: the 1st half, whatever the lead — nothing`, () => { const b = base(S, sp, game(sp, 1, 15, 0, 4, 30), rec); return [!(b.gl && b.gl.gt), b.gl]; });
  T(`(guard) §2 ${sp}: the drift trigger's price (noLearn) — nothing`, () => [!(bR0.gl && bR0.gl.gt) && !bR0.gl, bR0.gl]);
}

// ── §3 the NBA as 1.70.4 ──
if (!O) noHistory(check, '0833cce', '§3 the NBA against 1.70.4');
else {
  const rec = rec0('nba', 110, 112), S = load(NAMES, SET, { src: require('./_xs').noMarK(SRC) }); // (1.79.0 XS: the margin's measured spread in play off — the one thing that moved the NBA's spreads since; the total's price is the same with it on: tests/v1790xs_unit.js)
  for (const [nm, g] of [['a 30-point rout, 6:00 left', game('nba', 4, 6, 0, 82, 112)], ['a close game, 3rd quarter', game('nba', 3, 6, 0, 80, 84)], ['a 25-point lead, 2:00 left', game('nba', 4, 2, 0, 90, 115)]]) {
    T(`(guard) §3 the NBA, ${nm}: liveBase the same as 1.70.4`, () => { const a = base(S, 'nba', g, rec), b = base(O, 'nba', g, rec); return [JSON.stringify(a) === JSON.stringify(b) && !a.gl, [rest(a), rest(b)]]; });
    for (const pk of [pick, { ...pick, pick: 'Over 190.5' }, { market: 'Point Spread', pick: 'HOM -20.5', team: 'HOM', counts: 'score', confidence: 70, reason: '' }]) {
      T(`(guard) §3 the NBA, ${nm}: the tracker's ${pk.pick} the same as 1.70.4`, () => { const a = stOf(S, 'nba', g, rec, pk), b = stOf(O, 'nba', g, rec, pk); return [!!a && JSON.stringify(a) === JSON.stringify(b) && !a.gl, [a && a.p, b && b.p]]; });
    }
  }
  const sched = (us, them, n) => Array.from({ length: n }, (_, i) => ({ sc: `${us}-${them}`, o: us > them ? 'W' : 'L', s: 2027, i }));
  for (const [live, nm] of [[false, 'before the tip'], [true, 'in play']]) {
    const d = () => ({ game: live ? game('nba', 2, 0, 0, 52, 54) : game('nba', 1, 12, 0, 0, 0, { status: 'scheduled' }), teamIds: [A, H], live, flow: { sched: { [A]: sched(110, 112, 8), [H]: sched(116, 104, 8) }, noShape: true, sums: {} } });
    // (1.70.8: the NBA's home edge is 1.5 where the margin is used — HOOPS_PRE.nba, tests/v1708_hoops_unit.js —, so the margin, the overtime
    //  points and the final they make move on purpose; every other figure — the sides, each side's points, the total, the projected score in
    //  play — stays 1.70.4's to the last digit)
    const nba6 = /nba: \{ bM: 1, home: 1\.5 \}/.test(SRC), keep = m => { if (!nba6 || !m) return m; const x = JSON.parse(JSON.stringify(m)); for (const k of ['pre', 'live']) if (x[k]) { delete x[k].margin; delete x[k].otPts; delete x[k].final; }
      delete x.pre.pace; if (x.live) for (const k of ['a', 'h', 'T', 'w', 'how']) delete x.live[k]; return x; }; // (1.79.0: `pace` is kept beside the points, and the projected score in play is the anchored one — hoopsRest, tests/v1790m2_unit.js; with no box here the pre-game rate over what is left, checked below)
    T(`(guard) §3 the NBA's hoopsModel ${nm} the same as 1.70.4${nba6 ? ' (but its margin and overtime points — 1.70.8\'s home edge)' : ''}`, () => { const a = S.hoopsModel(d(), 'nba'), b = O.hoopsModel(d(), 'nba'); return [!!a && JSON.stringify(keep(a)) === JSON.stringify(keep(b)) && (!a.live || near(a.live.T, 106 + (1 - a.live.share) * a.pre.T, 1e-9)), a && a.pre]; });
  }
}

// ── §4 the pre-game margin ──
{
  const sched = (us, them, n) => Array.from({ length: n }, (_, i) => ({ sc: `${us}-${them}`, o: us > them ? 'W' : 'L', s: 2027, i }));
  const d = sp => ({ game: game(sp, 1, 20, 0, 0, 0, { status: 'scheduled' }), teamIds: [A, H], flow: { sched: { [A]: sched(70, 74, 8), [H]: sched(80, 66, 8) }, noShape: true, sums: {} } });
  const mA = S.hoopsModel(d('ncaam'), 'ncaam');
  // net: HOM (80 + 74)/2 = 77, AWY (70 + 66)/2 = 68 → 9 before the home edge
  T(`§4 men's college: the margin's scale on the sides' net (${mA && mA.pre.margin.toFixed(2)})`, () => [mA && mA.pre.margin > 9 + 3 + 1, mA && mA.pre]);
  T('(guard) §4 men\'s college: the total untouched', () => [mA && near(mA.pre.T, 77 + 68, 1e-9), mA && mA.pre]);
  if (O) T('(guard) §4 women\'s college\'s hoopsModel the same as 1.70.4', () => { const a = S.hoopsModel(d('ncaaw'), 'ncaaw'), b = O.hoopsModel(d('ncaaw'), 'ncaaw'); if (a && a.pre) delete a.pre.pace; /* (1.79.0: kept beside the points) */ return [!!a && JSON.stringify(a) === JSON.stringify(b), a && a.pre]; });
}

// ── §5 other sports to the last digit ──
if (!O) noHistory(check, '0833cce', '§5 the NHL, soccer and the NFL against 1.70.4');
else {
  const cases = [['nhl', game('nhl', 2, 8, 0, 1, 2), 2.8, 3.1], ['soccer', game('soccer', 2, 70, 0, 0, 1), 1.2, 1.4], ['nfl', game('nfl', 3, 7, 0, 14, 17), 21, 24]];
  for (const [sp, g, pa, ph] of cases) {
    const r = rec0(sp, pa, ph), a = base(N, sp, g, r), b = base(O, sp, g, r);
    T(`(guard) §5 ${sp}: liveBase the same as 1.70.4`, () => [JSON.stringify(a) === JSON.stringify(b), [a && a.ra, b && b.ra]]);
  }
}

// ── §6 what moved the rest, in words ──
{
  const pk = { ...pick, pick: 'Under 140.5' };
  const sG = stOf(S, 'ncaaw', gIn(), recIn(), pk), sB = stOf(S, 'ncaaw', game('ncaaw', 4, 6, 0, 40, 72), rec0('ncaaw', 64, 66), pk), sL = stOf(S, 'ncaaw', game('ncaaw', 3, 6, 0, 40, 44), rec0('ncaaw', 64, 66), pk);
  T(`§6 garbage time alone: st.gl 'gt' (${sG && sG.gl}); glLearn alone: 'learn' (${sL && sL.gl}); both: 'both' (${sB && sB.gl})`, () => [sG && sG.gl === 'gt' && sL && sL.gl === 'learn' && sB && sB.gl === 'both', [sG && sG.gl, sL && sL.gl, sB && sB.gl]]);
  T('§6 the words for each: garbage time alone never says learnt', () => { const G = S.GL_SAY || {}; return [/slowed for garbage time/.test(G.gt || '') && !/learnt/.test(G.gt || '') && /learnt from the game so far,$/.test(G.learn || '') && /learnt .* and slowed for garbage time/.test(G.both || ''), G]; });
  T('§6 Wait for the drop in a rout the reading was made in: "at the reading\'s rate, slowed for garbage time, from here"', () => { const rec = recIn(); rec.pred.team_picks = [{ ...pk, pick: 'Under 139.5' }]; /* (1.84.16: a total at 75 to 84 % waits for nothing any more — 140.5 is 76 % here, 139.5 is 71) */ try { S.tagBets(rec.pred, NM, 'ncaaw'); } catch {} on(S, 'ncaaw', gIn(), rec); const h = String(S.scalpHtml(rec) || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); return [/at the reading's rate, slowed for garbage time, from here/.test(h) && !/learnt from the game/.test(h), h.slice(0, 300)]; });
}
done();
