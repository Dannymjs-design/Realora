// 1.70.0 (n) — the NHL game that went 0–1 (CAR @ UTA, Real's game 2026020558), replayed and its experiments run on two whole seasons
// of the NHL's own play-by-play (offline, once — the figures are constants: the script reads them from nobody). The user: "can u go
// over the nhl game that went 0-1 … I wanted to replay that game and experiments because that is room for a feature and for other
// sports of stuff like that happening and would help a user"; the report read, "Do all".
//   R1  the late NHL margin from the walk's own final-margin distribution (nhlWalk's md), walked with the measured figures — the pull
//       at ~1:40 down 1 and ~2:30 down 2 (PULL_RS), an empty net the leader's at ~25 / ~32 goals a 60 (EN_M), the extra attacker's ~10
//       (X_M), the goalie back in after an empty-netter makes it 2 with little time left (PULL_AGAIN) —, its lift from the 3rd's start
//       (eased in over the 2nd's last 4 minutes), the rates it walks with leaving out the empty-net goals it adds itself (nhlNeShare);
//       the play-offs keep 1.29's; a made-up game (but a stop point's / the path chart's — spAt) 1.65.0 (e)'s; the drift trigger prices a
//       line the walk's margin priced again without it (en), the band between redraws follows the walk's own rest (rAt).
//   R2  the reading's rest by the season's own time shape of regulation goals (NHL_SH_ALL) until 6:00 left — eased back to the clock's own
//       share by 3:00 (NHL_SH_FROM / NHL_SH_TO) —, where the walk walks the pull the rest's league share of goals into an empty net left to
//       the walk (it adds its own — R1 counted them twice), and the overtime a level end brings priced at every point of regulation (otMix:
//       1.63.1 had it in the last quarter only); a line either moved is en, the drift trigger prices it again without; a made-up game (but
//       spAt's) and a part priced as a game of its own (readAsPicks' own(), rowOf) keep the clock's own share and no overtime.
//   R4  "Games like this" on the Total tile (glkHtml): a game far off its pace — the NBA, men's college and the NFL at the half against the
//       pre-game reading's 1st half, the NHL from 40:00 played by its goals against its shots on goal — says what such games did next, from
//       figures measured offline (ESPN's and the NHL's public finals): it doesn't carry (men's college: about a fifth). Display only.
// Made-up games in Real's shapes (no answer of Real's is kept here). "(guard)" checks pass on the branch head too.
//   node tests/v170n_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — on the branch head every
//   check fails but the "(guard)"s; a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const pc = r => (r && Number.isFinite(r.p) ? Math.round(r.p * 1000) / 10 : null);

const AWY = { id: 1, key: 'BOS', name: 'Bruins' }, HOM = { id: 2, key: 'TOR', name: 'Maple Leafs' };
const G = (a, h, period, min, sec, x = {}) => ({ id: 70, sport: 'nhl', season: 2026, seasonType: 'regularseason', status: 'inprogress', isClosed: false, period, periodName: ['', '1st', '2nd', '3rd'][period],
  timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: AWY, homeTeam: HOM, ...x });
const REC = (away = 2.9, home = 3.1) => ({ sport: 'nhl', at: Date.now() - 3600e3, kind: 'pre', label: 'BOS @ TOR', names: { a: ['BOS', 'Bruins'], h: ['TOR', 'Maple Leafs'] }, frac: 1, fracRaw: 1,
  pred: { projected_points: { away, home }, winner: { team: home >= away ? 'TOR' : 'BOS', win_probability: 55 }, team_picks: [], player_props: [] } });
const tp = (market, pick, team, counts = 'score') => ({ market, pick, team, counts, confidence: 60, reason: 'r' });
const NAMES = ['trackPick', 'trackPick0', 'liveBase', 'nhlWalk', 'cur', 'fracLeftRaw', 'PULL_SECS', 'PULL_RS', 'EN_RATE', 'X_RATE', 'EN_M', 'X_M', 'PULL_AGAIN', 'pullAgain', 'NHL_SH_ALL', 'NHL_SH_NE', 'nhlSh', 'nhlNeShare', 'NHL_SH_FROM', 'NHL_SH_TO'];
const mk = () => { const S = load(NAMES); Object.assign(S.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 70 }, key: 'nhl:70' }); return S; };
const set = (S, g) => { Object.assign(S.cur, { game: g, livePeriods: [], liveBox: [], liveTeamBox: [], boxAt: Date.now(), finalBox: null }); return g; };
const S = mk(), rec = REC();
const at = (a, h, per, m, s, x) => set(S, G(a, h, per, m, s, x));
const pr = (t, g, o) => S.trackPick(t, false, rec, g, [], o);
const lead = (a, h) => (a >= h ? 'BOS' : 'TOR');

// ─────────────────────────────── R1. the walk's own margin, the measured pull ───────────────────────────────
T('R1 the measured figures: the pull at ~1:40 down 1 and ~2:30 down 2, an empty net the leader\'s at 24.6 / 31.8 a 60, the extra attacker\'s 10.5 / 9.9; 1.29\'s kept for the play-offs (2:30 / 4:00, 14 and 6.4)',
  () => [S.PULL_RS && S.PULL_RS[1] === 100 && S.PULL_RS[2] === 150 && Math.abs(S.EN_M[1] * 3600 - 24.6) < 1e-9 && Math.abs(S.EN_M[2] * 3600 - 31.8) < 1e-9 && Math.abs(S.X_M[1] * 3600 - 10.5) < 1e-9 && Math.abs(S.X_M[2] * 3600 - 9.9) < 1e-9
    && S.PULL_SECS[1] === 150 && S.PULL_SECS[2] === 240 && Math.abs(S.EN_RATE - 14 / 60) < 1e-12 && Math.abs(S.X_RATE - 6.4 / 60) < 1e-12, [S.PULL_RS, S.EN_M, S.X_M]]);
T('R1 the goalie back in after an empty-netter makes it 2: pulled again 8% with under 0:30 left, 32% at 0:45, 76% at 1:30, 97% from 3:00 — straight between',
  () => { const f = S.pullAgain, n = (x, v) => Math.abs(f(x) - v) < 1e-9; return [f && n(5, 0.08) && n(15, 0.08) && n(30, 0.2) && n(45, 0.32) && n(90, 0.76) && n(180, 0.97) && n(500, 0.97), f && [5, 30, 45, 67.5, 90, 135, 180, 500].map(x => +f(x).toFixed(3))]; });
T('R1 the season\'s shape of regulation goals: 61 minutes, all from 1 down to 0, those not into an empty net from 0.938, never above all; the share not into one falls in the 3rd\'s last minutes',
  () => { const A = S.NHL_SH_ALL, N = S.NHL_SH_NE; const ok = Array.isArray(A) && A.length === 61 && N.length === 61 && A[0] === 1 && A[60] === 0 && N[60] === 0 && Math.abs(N[0] - 0.9377) < 1e-4 && A.every((v, i) => !i || v <= A[i - 1]) && N.every((v, i) => v <= A[i] + 1e-12 && (!i || v <= N[i - 1]));
    const r = [0, 1200, 2400, 3000, 3300, 3540, 3590].map(t => +S.nhlNeShare(t).toFixed(3)); return [ok && r.every((v, i) => !i || v <= r[i - 1] + 1e-9) && r[0] > 0.93 && r[5] < 0.5, r]; });
T('R1 nhlWalk gives the final margin of regulation (md): a distribution that adds to 1, whose mean is the walk\'s own goals — one up with 5:00 left',
  () => { const W = S.nhlWalk(3, 2, 300, 0.3 / 300, 0.32 / 300, null, null), md = W && W.md; if (!md) return [false, W && Object.keys(W)];
    let t = 0, mu = 0; for (const [z, q] of md) { t += q; mu += z * q; } const want = 0.3 + W.d[0] - (0.32 + W.d[1]); return [Math.abs(t - 1) < 1e-6 && Math.abs(mu - want) < 0.02, { t, mu, want }]; });

// one up with 10:00 left — the CAR @ UTA spot (2 seasons: the leader won by 2+ in 41.9% / 43.1% of such games; the panel said ~28%)
{
  const g = at(3, 2, 3, 10, 0), t = tp('Puck Line', 'BOS -1.5', 'BOS'), p = pr(t, g), q = pr(t, g, { noEn: true }), B = S.liveBase(rec, g);
  T('R1 one up with 10:00 left: the leader\'s −1.5 from the walk\'s own margin — about 40%, not the ~25% two Poissons gave', () => [p && p.p > 0.34 && p.p < 0.5, [pc(q), pc(p)]]);
  T('R1 … the line carries en (the drift trigger prices it again without the walk), and that price is the plain one — no md under noEn', () => [p && p.en && q && !q.en && q.p < p.p - 0.08 && B && B.md && !S.liveBase(rec, g, { noEn: true }).md, [p && p.en, q && q.en]]);
  const ml = pr(tp('Moneyline', 'BOS', 'BOS'), g), ot = pr(tp('Game to go to Overtime', 'Yes', 'game'), g), ml0 = pr(tp('Moneyline', 'BOS', 'BOS'), g, { noEn: true }), ot0 = pr(tp('Game to go to Overtime', 'Yes', 'game'), g, { noEn: true });
  // (R2: the price without — noEn — leaves the season's shape out too, whose busier last minutes give the trailer more time to tie)
  T('R1 … the trailer\'s pull makes a tie likelier too: overtime up (the same walk; the leader to win moves a point and a half at most)', () => [ot && ot0 && ml && ml0 && ot.p > ot0.p + 0.02 && Math.abs(ml.p - ml0.p) < 0.015, [pc(ot0), pc(ot), pc(ml0), pc(ml)]]);
}
// the lift from the 3rd's start; the 2nd's last 4 minutes ease it in
{
  const B1 = S.liveBase(rec, at(2, 1, 3, 18, 0)), B2 = S.liveBase(rec, at(2, 1, 2, 2, 0)), B3 = S.liveBase(rec, at(2, 1, 2, 4, 30)), B4 = S.liveBase(rec, at(1, 1, 3, 12, 0)), B5 = S.liveBase(rec, at(4, 1, 3, 12, 0));
  T('R1 the lift from the 3rd\'s start: one up with 18:00 left lifted; the 2nd\'s 2:00 eased in; its 4:30 not yet; level lifted too (a goal brings the pull); three up not',
    () => [B1 && B1.en && B2 && B2.en && B2.enD[0] + B2.enD[1] < B1.enD[0] + B1.enD[1] && B3 && !B3.en && B4 && B4.en && B5 && !B5.en, [B1 && B1.enD, B2 && B2.enD, B3 && B3.en, B4 && B4.enD, B5 && B5.en]]);
  T('R1 the margin from the walk at every point of regulation (the 1st too); none with noMore', () => { const g = at(0, 0, 1, 15, 0), b = S.liveBase(rec, g), n = S.liveBase(rec, g, { noMore: true }); return [b && b.md instanceof Map && n && !n.md, [!!(b && b.md), !!(n && n.md)]]; });
}
// the play-offs keep 1.29's figures
{
  const gR = at(3, 2, 3, 2, 0), BR = S.liveBase(rec, gR), gP = at(3, 2, 3, 2, 0, { seasonType: 'post' }), BP = S.liveBase(rec, gP);
  T('R1 the play-offs keep 1.29\'s pull — the walk told so (nhw.post), its lift at 2:00 down 1 under the regular season\'s', () => [BP && BP.nhw && BP.nhw.post === true && BR && BR.nhw && !BR.nhw.post && BP.enD && BR.enD && BP.enD[1] < BR.enD[1], [BR && BR.enD, BP && BP.enD]]);
}
// a made-up game: 1.65.0 (e)'s walk, no margin of its own — but a stop point's / the path chart's (spAt)
{
  const gM = at(3, 2, 3, 12, 0, { madeUp: true }), gA = at(3, 2, 3, 12, 0, { madeUp: true, spAt: 1 }), BM = S.liveBase(rec, gM), BA = S.liveBase(rec, gA);
  T('R1 a made-up game (Wait for the drop\'s "after the next goal") keeps 1.65.0 (e)\'s walk — none at 12:00, no margin of the walk\'s; a stop point\'s checkpoint (spAt) has both', () => [BM && !BM.en && !BM.md && BA && BA.en && BA.md, [BM && BM.en, !!(BM && BM.md), BA && BA.en, !!(BA && BA.md)]]);
}
// the guards: a goal never lowers the scoring side's chance; the clock alone never moves an even game's leader the wrong way
{
  const bad = [], badC = [];
  for (const per of [1, 2, 3]) for (const m of [19, 14, 10, 6, 3, 1]) for (const [a, h] of [[0, 0], [1, 0], [2, 1], [1, 2], [3, 1], [2, 2]]) {
    const g0 = at(a, h, per, m, 0), L = lead(a, h);
    for (const [mk2, pk] of [['Moneyline', L], ['Puck Line', `${L} -1.5`], ['Puck Line', `${L} +1.5`]]) {
      const t = tp(mk2, pk, L), p0 = pr(t, g0)?.p, ga = at(a + (L === 'BOS' ? 1 : 0), h + (L === 'TOR' ? 1 : 0), per, m, 0), p1 = pr(t, ga)?.p;
      if (Number.isFinite(p0) && Number.isFinite(p1) && p1 < p0 - 1e-9) bad.push(`${per} ${m}:00 ${a}-${h} ${pk}: ${p0.toFixed(4)} → ${p1.toFixed(4)}`);
    }
  }
  T('R1 (guard, monotone) a goal never lowers the scoring side\'s chance — the moneyline, −1.5 and +1.5 from every period, six scores', () => [!bad.length, bad.slice(0, 6)]);
  const even = REC(3, 3);
  for (const [a, h] of [[1, 0], [2, 1], [3, 1], [2, 0]]) { let last = -1; for (let s = 3590; s >= 10; s -= 40) { const per = s > 2400 ? 1 : s > 1200 ? 2 : 3, left = s - (3 - per) * 1200, g = at(a, h, per, Math.floor(left / 60), left % 60); const p = S.trackPick(tp('Moneyline', 'BOS', 'BOS'), false, even, g, [])?.p; if (Number.isFinite(p)) { if (p < last - 1e-9) badC.push(`${a}-${h} at ${s}s: ${last.toFixed(4)} → ${p.toFixed(4)}`); last = p; } } }
  T('R1 (guard, monotone) between even sides the clock alone never lowers the leader\'s chance to win', () => [!badC.length, badC.slice(0, 6)]);
}

// the combos' simulation reads the same walk: its margin (md) for the whole-game margin lines, and an empty-net goal is no goalie's
{
  const SN = ['sgpBuild', 'sgpSim', 'sgpSimFor', 'sgpVar', 'sgpLeg', 'sgpPrice', 'sgpPrep', 'sgpMdReg', 'supportOf', 'trackPick', 'tagBets', 'genLines', 'genPred', 'cur', 'fracLeftRaw', 'goalCurve', 'liveBase'];
  const X = load(SN, { settings: { minConf: 60, learn: true } }), { FX, moment, build } = require('./_sgp_fx')(X, 60);
  const one = (fl, legRx) => { const m = moment(FX.nhl(), fl), b = build(X, m), sim = X.sgpSim({ ...m.rec, gen: b.gen, at: b.saved.at, label: b.saved.label }, b.out.prep), r = [];
    for (const [L, isProp] of [[m.pred.team_picks, false], [m.pred.player_props, true]]) for (const t of L) { if (!legRx.test(`${t.market} ${t.pick || ''}`)) continue;
      const leg = X.sgpLeg(t, isProp, sim.rec, { P: sim.P, parts: b.out.prep.parts }), x = leg && X.sgpVar(sim, leg.v); if (!x) continue;
      const st = X.trackPick(t, isProp, m.rec, m.game, m.box); if (!st || st.done) continue; r.push({ t: `${t.market} ${t.pick || t.line}`, sim: X.sgpPrice(x, leg, 'nhl') * 100, tr: st.p * 100 }); }
    return { m, b, r }; };
  let A = null; try { A = one(0.1, /^Puck Line/); } catch (e) { A = { err: e.message }; }
  T('R1 the combos\' simulation is given the walk\'s margin and its goals into an empty net (sgpPrep\'s base: md, enE) — the 3rd\'s 6:00, level', () => [A && A.b && Array.isArray(A.b.out.prep?.base?.md) && A.b.out.prep.base.md.length > 3 && Array.isArray(A.b.out.prep.base.enE), A && (A.err || Object.keys(A.b?.out?.prep?.base || {}))]);
  T('R1 (guard) … its puck line within 1.5 of the tracker\'s, as every score leg (v132_sgp_model\'s rule)', () => [A && A.r && A.r.length && A.r.every(x => Math.abs(x.sim - x.tr) <= 1.5), A && (A.err || A.r.map(x => `${x.t}: ${x.sim.toFixed(1)} / ${x.tr.toFixed(1)}`))]);
  // a goalie's goals against: the other side's goals still to come, less those the walk puts into his empty net
  let GA = null; try {
    const m = moment(FX.nhl(), 0.08, { game: () => ({ game: { id: 7, sport: 'nhl', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 4, timeRemainingSeconds: 48, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'BOS' }, homeTeam: { key: 'TOR' }, seasonType: 'regular', awayTeamScore: 3, homeTeamScore: 2 },
      per: [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: 1, homeTeamScore: 1 }, { label: '3rd', sequence: 3, awayTeamScore: 1, homeTeamScore: 0 }] }) });
    const b = build(X, m), sim = X.sgpSim({ ...m.rec, gen: b.gen, at: b.saved.at, label: b.saved.label }, b.out.prep), B = b.out.prep.base;
    const ga = X.sgpVar(sim, 'pl:joseph woll:ga'), N = ga && ga.v.length; let s = 0; for (let i = 0; i < N; i++) s += ga.v[i];
    GA = { mean: N ? s / N - (ga.at0 || 0) : null, rest: +B.ra, en: B.enE && +B.enE[0] };
  } catch (e) { GA = { err: e.message }; }
  T('R1 … up 3-2 with 4:48 left, TOR\'s goalie\'s goals against to come: BOS\'s rest less its goals into his empty net (enE), not all of it', () => [GA && GA.en > 0.01 && Number.isFinite(GA.mean) && Math.abs(GA.mean - (GA.rest - GA.en)) < 0.04 && GA.mean < GA.rest - 0.01, GA]);
}

// ─────────────────────────────── R2. the season's time shape, overtime at every point ───────────────────────────────
{
  const g = at(1, 1, 2, 10, 0), B = S.liveBase(rec, g), Bn = S.liveBase(rec, g, { noEn: true }), want = [2.9, 3.1].map(v => (S.nhlSh ? v * S.nhlSh(1800, false) : NaN));
  T('R2 1-1 at the 2nd\'s 10:00, a pre-game reading: each side\'s rest its projection × the season\'s share of regulation goals still to come (more than the clock\'s half), flagged; the drift trigger\'s price (noEn) the clock\'s own half',
    () => [B && B.shp && Math.abs(B.ra - want[0]) < 1e-9 && Math.abs(B.rh - want[1]) < 1e-9 && want[0] > 1.45 && Bn && !Bn.shp && Math.abs(Bn.ra - 1.45) < 1e-9, [B && [B.ra, B.rh, B.shp], want, Bn && Bn.ra]]);
  const live = { ...rec, live: { away: 1, home: 1, period: '2nd', pnum: 2, clock: '10:00' }, frac: 0.5, fracRaw: 0.5, pred: { ...rec.pred, projected_points: { away: 2.4, home: 2.5 } } }, BL = S.liveBase(live, g);
  T('R2 (guard) an in-game reading made at that very moment keeps its own rest (the shape\'s share from its moment is 1)', () => [BL && !BL.shp && Math.abs(BL.ra - 1.4) < 1e-9 && Math.abs(BL.rh - 1.5) < 1e-9, BL && [BL.ra, BL.rh, BL.shp]]);
  // the shape whole until 6:00 left, eased back to the clock's own share by 3:00 (both sides by one factor: the rest without the walk over 1.28's)
  const F = (m, sec) => { const x = S.liveBase(rec, at(0, 0, 3, m, sec)), sx = m * 60 + sec, lin = (2.9 * sx) / 3600; return x ? (x.ra - (x.enD ? x.enD[0] : 0)) / lin : NaN; };
  const f7 = F(7, 0), f45 = F(4, 30), f2 = F(2, 0), w7 = S.nhlSh ? S.nhlSh(3600 - 420, false) / (420 / 3600) : NaN;
  T('R2 … whole at 7:00 left (the 3rd\'s busier end), eased by 3:00 — between at 4:30 —, the clock\'s own share at 2:00', () => [S.NHL_SH_FROM === 360 && S.NHL_SH_TO === 180 && Math.abs(f7 - w7) < 1e-9 && f7 > 1.1 && f45 > 1 && f45 < f7 && Math.abs(f2 - 1) < 1e-9, [f7, w7, f45, f2]]);
}
{ // where the walk walks the pull, the rest's league share of goals into an empty net is the walk's (R1 counted them twice)
  const g = at(2, 3, 3, 2, 0), B = S.liveBase(rec, g), sx = 120, was = [(2.9 * sx) / 3600, (3.1 * sx) / 3600], rho = S.nhlNeShare ? S.nhlNeShare(3600 - sx) : NaN;
  let W = null; try { W = S.nhlWalk(2, 3, sx, (was[0] / sx) * rho, (was[1] / sx) * rho, null, null, false); } catch { W = null; }
  const want = W ? [W.d[0] - (1 - rho) * was[0], W.d[1] - (1 - rho) * was[1]] : null;
  T('R2 down 1 with 2:00 left: what the walk changes is its own lift less the rest\'s share of goals into an empty net (1 − nhlNeShare) — both still lifted, the leader the more', () => [B && want && B.enD && Math.abs(B.enD[0] - want[0]) < 1e-9 && Math.abs(B.enD[1] - want[1]) < 1e-9 && rho < 0.8 && B.enD[0] > 0 && B.enD[1] > B.enD[0], [B && B.enD, want, rho]]);
}
{ // overtime at every point of regulation
  const g = at(1, 1, 2, 10, 0), u = pr(tp('Total Goals', 'Under 2.5', 'game'), g), u0 = pr(tp('Total Goals', 'Under 2.5', 'game'), g, { noEn: true }), o = pr(tp('Total Goals', 'Over 4.5', 'game'), g), o0 = pr(tp('Total Goals', 'Over 4.5', 'game'), g, { noEn: true });
  T('R2 1-1 at the 2nd\'s 10:00: Under 2.5 can\'t win — a level end brings overtime\'s goal or the shoot-out\'s (1.63.1 priced it only in the last quarter) —, en; the drift trigger\'s price the plain one', () => [u && u.p < 0.005 && u.en && u0 && !u0.en && u0.p > 0.02, [pc(u), pc(u0)]]);
  T('R2 … a total the shape and the overtime move carries en, its price without them (noEn) the plain one', () => [o && o.en && o0 && !o0.en && o.p > o0.p, [pc(o0), pc(o)]]);
  const gM = at(1, 1, 2, 10, 0, { madeUp: true }), BM = S.liveBase(rec, gM), gA = at(1, 1, 2, 10, 0, { madeUp: true, spAt: 1 }), BA = S.liveBase(rec, gA);
  T('R2 a made-up game (Wait for the drop\'s "after the next goal") keeps the clock\'s own share and no overtime of its own; a stop point\'s checkpoint (spAt) has both', () => [BM && !BM.shp && !BM.ox && Math.abs(BM.ra - 1.45) < 1e-9 && BA && BA.shp && BA.ox, [BM && [BM.ra, BM.shp, BM.ox], BA && [BA.ra, BA.shp, BA.ox]]]);
  const RO = { ...rec, rowOf: '2', rowPts: { away: 1, home: 1 } }, BR = S.liveBase(RO, at(1, 1, 2, 10, 0));
  T('R2 (guard) a period priced as a game of its own (readAsPicks\' own(): rowOf) — no shape, no overtime, no walk\'s margin', () => [BR && !BR.shp && !BR.ox && !BR.md && !BR.en, BR && [BR.shp, BR.ox, !!BR.md, BR.en]]);
}
{ // the clock alone never lowers an Under at a fixed score — no step at the shape's edges, none at 1.63.1's last quarter
  const bad = [];
  for (const [a, h] of [[0, 0], [1, 1], [2, 2], [2, 1], [1, 2], [3, 1], [2, 3]]) for (const k of [0, 1, 2]) {
    const t = tp('Total Goals', `Under ${a + h + k + 0.5}`, 'game'); let last = null;
    for (let T0 = 2400; T0 <= 3570; T0 += 15) { const per = T0 >= 2400 ? 3 : 2, left = 3600 - T0, g = at(a, h, per, Math.floor(left / 60), left % 60), r = pr(t, g), p = r ? (r.done === 'won' ? 1 : r.done === 'lost' ? 0 : r.p) : null;
      if (p != null && last != null && p < last.p - 1e-9) bad.push(`${a}-${h} Under ${a + h + k + 0.5} ${Math.floor(last.left / 60)}:${String(last.left % 60).padStart(2, '0')} → ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}: ${(last.p * 100).toFixed(2)} → ${(p * 100).toFixed(2)}`);
      if (p != null) last = { p, left }; }
  }
  T('R2 (monotone) the 3rd\'s clock alone never lowers an Under at a fixed score — seven scores, three lines each, every 15 s (no step at 6:00 or 3:00, none at 15:00 where 1.63.1\'s overtime began)', () => [!bad.length, bad.slice(0, 6)]);
}

{ // a line that can't lose is no line to wait for (1.58.2's rule for a line already won): the NHL's next Over at a level score
  const W = load(['scalpTarget', 'cur', 'trackPick', 'settings'], { settings: { minConf: 60, totalsHigh: true } });
  Object.assign(W.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 70 }, key: 'nhl:70', preds: { pre: rec }, data: rec });
  const tw = (a, h, per, m, up = 3) => { const g = G(a, h, per, m, 0); Object.assign(W.cur, { game: g, livePeriods: [], liveBox: [], liveTeamBox: [], boxAt: Date.now(), finalBox: null }); let x = null; try { x = W.scalpTarget(tp('Total Goals', `Over ${a + h + up + 0.5}`, 'game'), rec, 40, true); } catch (e) { x = { err: e.message }; } return x; };
  const x1 = tw(1, 1, 2, 13), x2 = tw(1, 1, 3, 4, 2);
  T('R2 "Wait for the drop" names no line that can\'t lose: 1-1 in the 2nd, the next Over is certain (a level end brings overtime\'s goal or the shoot-out\'s, now priced from the 1st period on) — none, said as such (sure), never "85%+ at Over 2.5 (100%) — wait"',
    () => [x1 && x1.none && x1.won && x1.sure && !(x1.c >= 100), x1]);
  T('R2 (guard) … a line the score has already won is still said won (1-1 with 4:00 left: Over 1.5), never sure', () => [x2 && x2.none && x2.won && !x2.sure && x2.L === 1.5, x2]);
}

// ─────────────────────────────── R4. "Games like this" on the Total tile ───────────────────────────────
{
  const S4 = load(['glkHtml', 'glkPre1', 'ladTot', 'cur', 'GLK', 'GLK_HK', 'GLK_K', 'trackPick']);
  const AW = { id: 1, key: 'BOS', name: 'Celtics' }, HO = { id: 2, key: 'NYK', name: 'Knicks' };
  const G4 = (sp, a, h, period, min, sec, x = {}) => ({ id: 71, sport: sp, season: 2026, seasonType: 'regularseason', status: 'inprogress', isClosed: false, period, periodName: '', timeRemainingMinutes: min, timeRemainingSeconds: sec,
    awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: AW, homeTeam: HO, ...x });
  const R4 = (sp, away, home, pp = [], o = {}) => ({ sport: sp, at: Date.now() - 7200e3, kind: 'pre', label: 'BOS @ NYK', names: { a: ['BOS', 'Celtics'], h: ['NYK', 'Knicks'] }, frac: 1, fracRaw: 1,
    pred: { projected_points: { away, home }, period_points: pp, winner: { team: 'NYK', win_probability: 55 }, team_picks: [], player_props: [] }, ...o });
  const rows = (...p) => p.map((x, i) => ({ sequence: i + 1, label: `${i + 1}`, awayTeamScore: x ? x[0] : null, homeTeamScore: x ? x[1] : null }));
  const on = (sp, g, rw, rec, o = {}) => { Object.assign(S4.cur, { sport: sp, watch: { sport: sp, id: 71 }, key: `${sp}:71`, game: g, livePeriods: rw, liveBox: [], liveTeamBox: o.tb || [], boxAt: o.boxAt ?? Date.now(), boxMom: null, finalBox: null, preds: o.preds || { pre: rec }, data: rec });
    if (o.readAt) S4.cur.boxMom = { key: S4.cur.key, rows: { per: rw, where: JSON.stringify(o.readAt) } }; // (the moment Real's rows were read — rowsBehind)
    return g; };
  const txt = h => String(h || '').replace(/<[^>]+>/g, '').trim();
  const L = (sp, rec, gl) => { try { return txt(S4.glkHtml(rec, S4.cur.game, sp, gl)); } catch (e) { return `threw: ${e.message}`; } };
  const sv = o => Object.entries(o).map(([label, value]) => ({ label, value })), TB = (a, h) => [{ teamId: 1, statValues: sv({ sog: a, hits: 10 }) }, { teamId: 2, statValues: sv({ sog: h, hits: 12 }) }];

  // the NBA at the half: projected 115-117 (232, its 1st half 232 × 0.505 = 117.2), the 1st half 45 + 50 = 95 — 22 under, past 1.5 × 12
  const nba = R4('nba', 115, 117);
  on('nba', G4('nba', 45, 50, 2, 0, 0, { periodName: 'Half' }), rows([22, 25], [23, 25], null, null), nba);
  const h1 = L('nba', nba);
  T('R4 the NBA at the half, 22 under the pre-game reading\'s 1st half (its total × the usual share): "Games like this" — it doesn\'t carry, the 2nd half back to the usual pace, the measured band and its n',
    () => [/^Games like this: the 1st half ran 22 under the pre-game reading's pace \(95 against 117\.2, its total × the 1st half's usual share\)\. It doesn't carry — in games 18\+ under at the half \(23\.2 under on average\), the 2nd half went back to the usual pace: 1\.5 under it, against 0\.5 under in all games \(NBA, 2025-26 and this season, 120 games\)\.$/.test(h1), h1]);
  let lt = null; try { lt = S4.ladTot(nba); } catch { lt = null; }
  const ht = lt && lt.html || '', iH = ht.indexOf('lhd'), iG = ht.indexOf('lglk'), iB = ht.indexOf('class="lr');
  T('R4 … on the Total tile in play, under its head and above its lines', () => [iH >= 0 && iG > iH && (iB < 0 || iG < iB), [iH, iG, iB]]);
  on('nba', G4('nba', 64, 65, 3, 6, 0), rows([22, 25], [23, 25], [19, 15], null), nba);
  T('R4 … through the 2nd half, from Real\'s rows of the 1st (a row after it filled in)', () => [/ran 22 under/.test(L('nba', nba)), L('nba', nba)]);
  on('nba', G4('nba', 74, 79, 2, 0, 0, { periodName: 'Half' }), rows([37, 40], [37, 39], null, null), nba);
  const ov = L('nba', nba);
  T('R4 … a 1st half far over its pace says over, with its own band', () => [/ran 36 over/.test(ov) && /in games 18\+ over at the half \(23\.6 over on average\), the 2nd half went back to the usual pace: 0\.9 under it/.test(ov) && /97 games/.test(ov), ov]);
  const nbaQ = R4('nba', 115, 117, [{ period: 'Q1', away: 28, home: 29 }, { period: 'Q2', away: 27, home: 28 }, { period: 'Q3', away: 30, home: 30 }, { period: 'Q4', away: 30, home: 30 }]);
  on('nba', G4('nba', 45, 50, 2, 0, 0, { periodName: 'Half' }), rows([22, 25], [23, 25], null, null), nbaQ);
  T('R4 … the reading\'s own 1st half where it has one (Q1 + Q2 = 112) — 17 under, inside 18: none; 1 more point under it: the line, by its own half', () => {
    const a = L('nba', nbaQ); on('nba', G4('nba', 44, 50, 2, 0, 0, { periodName: 'Half' }), rows([21, 25], [23, 25], null, null), nbaQ); const b = L('nba', nbaQ);
    return [a === '' && /ran 18 under the pre-game reading's pace \(94 against 112\.0\)\./.test(b), [a, b]]; });
  const none = [];
  const no = (what, sp, g, rw, rec, o) => { on(sp, g, rw, rec, o); const x = L(sp, rec); if (x !== '') none.push(`${what}: ${x.slice(0, 60)}`); };
  no('within 1.5 sd', 'nba', G4('nba', 55, 60, 2, 0, 0, { periodName: 'Half' }), rows([27, 30], [28, 30], null, null), nba);
  no('before the half', 'nba', G4('nba', 40, 50, 2, 3, 0), rows([22, 25], [18, 25], null, null), nba);
  no('rows behind the score (read at the 2nd\'s 3:00, scored since)', 'nba', G4('nba', 49, 52, 2, 0, 0, { periodName: 'Half' }), rows([22, 25], [20, 25], null, null), nba, { readAt: [2, '2nd', 3, 0, 0, 0, 0, 'inprogress'] });
  no('overtime', 'nba', G4('nba', 100, 100, 5, 3, 0), rows([22, 25], [23, 25], [27, 25], [28, 25], [0, 0]), nba);
  no('no pre-game reading', 'nba', G4('nba', 45, 50, 2, 0, 0, { periodName: 'Half' }), rows([22, 25], [23, 25], null, null), { ...nba, kind: 'half', live: { pnum: 2 } }, { preds: { half: { ...nba, kind: 'half', live: { pnum: 2 } } } });
  no('the final', 'nba', G4('nba', 95, 100, 4, 0, 0, { status: 'closed', isClosed: true }), rows([22, 25], [23, 25], [25, 25], [25, 25]), nba);
  for (const sp of ['wnba', 'ncaaw', 'ncaaf', 'soccer', 'mlb']) no(`not measured: ${sp}`, sp, G4(sp, 20, 30, sp === 'mlb' ? 7 : 3, 5, 0), rows([10, 15], [10, 15], [0, 0]), R4(sp, 60, 70));
  T('R4 none within 1.5 of the league\'s spread, before the half, from rows behind the score, in overtime, without a pre-game reading, at the final, nor in a sport not measured (the WNBA, women\'s college, college football, soccer, baseball)', () => [!none.length, none]);

  // men's college: 72-75 (its 1st half 147 × 0.475 = 69.8), 25-28 at the half — 17 under
  const cm = R4('ncaam', 72, 75);
  on('ncaam', G4('ncaam', 25, 28, 2, 20, 0, { periodName: 'Half' }), rows([25, 28], null), cm);
  const c0 = L('ncaam', cm), c1 = L('ncaam', cm, true);
  T('R4 men\'s college: about a fifth of it carries — the band and all games\' 2nd half against the pre-game pace; "the lines above lean that way" only where glLearn moved the rest',
    () => [/the 1st half ran 17 under the pre-game reading's pace \(53 against 69\.8, its total × the 1st half's usual share\)\. About a fifth of it carries — in games 15\.8\+ under at the half \(20\.4 under on average\), the 2nd half ran 5\.5 under the pre-game pace, against 1\.2 under in all games \(men's college, this season, 108 games\)\.$/.test(c0)
      && c1 === `${c0} The lines above lean that way already: they learn the pace from the game since the reading.`, [c0, c1]]);
  // the NFL: 24-21 with its own halves (13 + 10 = 23), 3-0 into the 3rd — 20 under
  const nf = R4('nfl', 24, 21, [{ period: 'Q1', away: 7, home: 5 }, { period: 'Q2', away: 6, home: 5 }]);
  on('nfl', G4('nfl', 3, 0, 3, 15, 0), rows([3, 0], [0, 0], [0, 0], null), nf);
  const f0 = L('nfl', nf);
  T('R4 the NFL: it doesn\'t carry — from 1.5 × 9 points off at the half (the 2+ sd bands too thin to quote)', () => [/^Games like this: the 1st half ran 20 under the pre-game reading's pace \(3 against 23\.0\)\. It doesn't carry — in games 13\.5\+ under at the half \(16\.3 under on average\), the 2nd half went back to the usual pace: 1\.9 under it, against 0\.1 over in all games \(NFL, 2025 and this season, 23 games\)\.$/.test(f0), f0]);

  // the NHL — CAR @ UTA itself: 0-1 after two, 18 + 21 shots on goal (4.1 at the league's 10.5%) — 3.1 short
  const hk = R4('nhl', 2.9, 3.1);
  on('nhl', G4('nhl', 0, 1, 2, 0, 0, { periodName: '2nd' }), rows([0, 0], [0, 1], null), hk, { tb: TB(18, 21) });
  const k0 = L('nhl', hk);
  T('R4 the NHL, CAR @ UTA at the 2nd intermission (0-1 on 39 shots): goals short of the shots don\'t carry — games like it scored 2.17 more against 2.15 in all games',
    () => [/^Games like this: 1 goal on 39 shots on goal — 3\.1 short of the league's 10\.5% of them\. It doesn't carry — games 2\+ goals short of their shots after two periods scored 2\.17 more in regulation, against 2\.15 in all games \(NHL, 2025-26 and this season, 242 games\)\.$/.test(k0), k0]);
  on('nhl', G4('nhl', 0, 1, 3, 8, 0), rows([0, 0], [0, 1], [0, 0]), hk, { tb: TB(24, 27) });
  const k1 = L('nhl', hk); on('nhl', G4('nhl', 0, 1, 3, 4, 0), rows([0, 0], [0, 1], [0, 0]), hk, { tb: TB(26, 30) }); const k2 = L('nhl', hk);
  T('R4 … each checkpoint its own figures: with 10:00 left 1.35 against 1.23 (289 games), with 5:00 left 0.92 against 0.81 (326)', () => [/with 10 minutes left scored 1\.35 more in regulation, against 1\.23 in all games .*289 games/.test(k1) && /with 5 minutes left scored 0\.92 more in regulation, against 0\.81 in all games .*326 games/.test(k2), [k1, k2]]);
  on('nhl', G4('nhl', 5, 4, 2, 0, 0, { periodName: '2nd' }), rows([3, 2], [2, 2], null), hk, { tb: TB(25, 26) });
  const k3 = L('nhl', hk);
  T('R4 … goals past the shots: 9 on 51 (5.4 at 10.5%) — 3.6 past, its own band', () => [/^Games like this: 9 goals on 51 shots on goal — 3\.6 past the league's 10\.5% of them\. It doesn't carry — games 2\+ goals past their shots after two periods scored 2\.19 more in regulation, against 2\.15 in all games \(NHL, 2025-26 and this season, 263 games\)\.$/.test(k3), k3]);
  const nh = [];
  const nno = (what, g, rw, o) => { on('nhl', g, rw, hk, o); const x = L('nhl', hk); if (x !== '') nh.push(`${what}: ${x.slice(0, 60)}`); };
  nno('before 40:00 played', G4('nhl', 0, 1, 2, 5, 0, { periodName: '2nd' }), rows([0, 0], [0, 1], null), { tb: TB(18, 21) });
  nno('within 2 goals', G4('nhl', 2, 1, 2, 0, 0, { periodName: '2nd' }), rows([1, 0], [1, 1], null), { tb: TB(18, 21) });
  nno('an old box', G4('nhl', 0, 1, 2, 0, 0, { periodName: '2nd' }), rows([0, 0], [0, 1], null), { tb: TB(18, 21), boxAt: Date.now() - 10 * 60e3 });
  nno('an all-zero box', G4('nhl', 0, 1, 2, 0, 0, { periodName: '2nd' }), rows([0, 0], [0, 1], null), { tb: TB(0, 0) });
  nno('overtime', G4('nhl', 1, 1, 4, 3, 0, { periodName: 'OT' }), rows([0, 0], [0, 1], [1, 0], [0, 0]), { tb: TB(30, 33) });
  T('R4 the NHL none before 40:00 played, within 2 goals of the shots, from an old or all-zero box, or in overtime', () => [!nh.length, nh]);

  // display only
  const t4 = { market: 'Total Goals', pick: 'Under 2.5', team: 'game', counts: 'score', confidence: 60, reason: 'r' };
  on('nhl', G4('nhl', 0, 1, 3, 8, 0), rows([0, 0], [0, 1], [0, 0]), hk, { tb: TB(24, 27) });
  let p0 = null, p1 = null; try { p0 = S4.trackPick(t4, false, hk, S4.cur.game, []); L('nhl', hk); S4.ladTot(hk); p1 = S4.trackPick(t4, false, hk, S4.cur.game, []); } catch { p0 = p1 = null; }
  T('R4 (guard) display only: a line\'s price is the same before and after the tile is drawn', () => [p0 && p1 && p0.p === p1.p, [p0 && p0.p, p1 && p1.p]]);
}

done();
