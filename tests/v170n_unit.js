// 1.70.1 (n) — the NHL game that went 0–1 (CAR @ UTA, Real's game 2026020558), replayed and its experiments run on two whole seasons
// of the NHL's own play-by-play (offline, once — the figures are constants: the script reads them from nobody). The user: "can u go
// over the nhl game that went 0-1 … I wanted to replay that game and experiments because that is room for a feature and for other
// sports of stuff like that happening and would help a user"; the report read, "Do all".
//   R1  the late NHL margin from the walk's own final-margin distribution (md), walked with the measured figures — the pull at ~1:40
//       down 1 and ~2:30 down 2 (PULL_RS), an empty net the leader's at ~25 / ~32 goals a 60 (EN_M), the extra attacker's ~10 (X_M), the
//       goalie back in after an empty-netter makes it 2 with little time left (PULL_AGAIN); the play-offs keep 1.29's; a made-up game (but a
//       stop point's / the path chart's — spAt — and, since 1.70.1 (n), Wait for the drop's — stw) 1.65.0 (e)'s.
//   R2  (1.70.1 (n)'s first build: the reading's rest by the season's time shape, the overtime a level end brings at every point) — replaced in 1.70.1 (n).
//   R4  "Games like this" on the Total tile (glkHtml): a game far off its pace — the NBA, men's college and the NFL at the half against the
//       pre-game reading's 1st half, the NHL from 40:00 played by its goals against its shots on goal — says what such games did next, from
//       figures measured offline (ESPN's and the NHL's public finals). Display only.
// 1.70.1 (n) — the review of its first build:
//   A   the rest of regulation walked by the game's state (nhlWalkS): before the 3rd the season's shape, in it each side's rate by its state
//       — level, up or down 1, 2, 3+ — with both goalies in (NHL_ST, nhlStAt: measured from those states, not the clock's share less the
//       empty nets), the pull in the walk (down 3 too, late: PULL_3), whole-game totals from the walk's own joint (J) — level games late no
//       longer overconfident, and a goal never raises an Under.
//   B   the Projections tab's part being played takes the walk's own rest: the part that ends regulation the Final's, so they add up.
//   C   Wait for the drop's "after the next goal" game (stw) priced as its card is.
//   D   a goalie's goals against — the tracker's card, its support and the combos — one rest (nhlGaDist), an overtime goal at a level end.
//   E   the drift trigger: a line is en only where the pull moves it (1.29's window), so it compares the card's own price elsewhere.
//   F   the words of "Wait for the drop" for a line that can't lose, and of "Games like this".
// Made-up games in Real's shapes (no answer of Real's is kept here). "(guard)" checks pass on its first build's head (df91117) too.
//   node tests/v170n_unit.js            (RP_FILE=<another copy of the script> runs it against that copy — on its first build's head (df91117) every
//   1.70.1 (n) check fails but the "(guard)"s; a name the copy lacks makes its checks fail, never the file stop)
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
const pv = r => (!r ? null : r.done === 'won' ? 1 : r.done === 'lost' ? 0 : r.p);

const AWY = { id: 1, key: 'BOS', name: 'Bruins' }, HOM = { id: 2, key: 'TOR', name: 'Maple Leafs' };
const G = (a, h, period, min, sec, x = {}) => ({ id: 70, sport: 'nhl', season: 2026, seasonType: 'regularseason', status: 'inprogress', isClosed: false, period, periodName: ['', '1st', '2nd', '3rd'][period],
  timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: AWY, homeTeam: HOM, ...x });
const Gs = (a, h, sx, x = {}) => { const per = 3 - Math.floor((sx - 1e-9) / 1200), left = sx - (3 - per) * 1200; return G(a, h, per, Math.floor(left / 60), Math.round(left % 60), x); }; // (sx seconds of regulation left)
const REC = (away = 2.9, home = 3.1, pp = null) => ({ sport: 'nhl', at: Date.now() - 3600e3, kind: 'pre', label: 'BOS @ TOR', names: { a: ['BOS', 'Bruins'], h: ['TOR', 'Maple Leafs'] }, frac: 1, fracRaw: 1,
  pred: { projected_points: { away, home }, ...(pp ? { period_points: pp } : {}), winner: { team: home >= away ? 'TOR' : 'BOS', win_probability: 55 }, team_picks: [], player_props: [] } });
const tp = (market, pick, team, counts = 'score') => ({ market, pick, team, counts, confidence: 60, reason: 'r' });
const NAMES = ['trackPick', 'trackPick0', 'liveBase', 'nhlWalk', 'nhlWalkS', 'nhlStAt', 'nhlQ', 'cur', 'fracLeftRaw', 'PULL_SECS', 'PULL_RS', 'EN_RATE', 'X_RATE', 'EN_M', 'X_M', 'PULL_AGAIN', 'pullAgain',
  'NHL_SH_ALL', 'nhlSh', 'NHL_ST', 'NHL_ST_S', 'PULL_3', 'EN_M3', 'X_M3', 'NHL_3_LATE', 'pull3At', 'nhlGaDist', 'NHL_OT_GOAL', 'NHL_OT_RATE', 'projLive', 'gameProjHtml', 'scalpPlan', 'settings'];
const mk = () => { const S = load(NAMES, { settings: { minConf: 60, totalsHigh: true } }); Object.assign(S.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 70 }, key: 'nhl:70' }); return S; };
const set = (S, g, per = []) => { Object.assign(S.cur, { game: g, livePeriods: per, liveBox: [], liveTeamBox: [], boxAt: Date.now(), finalBox: null }); return g; };
const S = mk(), rec = REC();
const at = (a, h, per, m, s, x) => set(S, G(a, h, per, m, s, x));
const pr = (t, g, o, r = rec) => S.trackPick(t, false, r, g, [], o);
const lead = (a, h) => (a >= h ? 'BOS' : 'TOR');

// ─────────────────────────────── R1. the walk's own margin, the measured pull ───────────────────────────────
T('R1 the measured figures: the pull at ~1:40 down 1 and ~2:30 down 2, an empty net the leader\'s at 24.6 / 31.8 a 60, the extra attacker\'s 10.5 / 9.9; 1.29\'s kept for the play-offs (2:30 / 4:00, 14 and 6.4)',
  () => [S.PULL_RS && S.PULL_RS[1] === 100 && S.PULL_RS[2] === 150 && Math.abs(S.EN_M[1] * 3600 - 24.6) < 1e-9 && Math.abs(S.EN_M[2] * 3600 - 31.8) < 1e-9 && Math.abs(S.X_M[1] * 3600 - 10.5) < 1e-9 && Math.abs(S.X_M[2] * 3600 - 9.9) < 1e-9
    && S.PULL_SECS[1] === 150 && S.PULL_SECS[2] === 240 && Math.abs(S.EN_RATE - 14 / 60) < 1e-12 && Math.abs(S.X_RATE - 6.4 / 60) < 1e-12, [S.PULL_RS, S.EN_M, S.X_M]]);
T('R1 the goalie back in after an empty-netter makes it 2: pulled again 8% with under 0:30 left, 32% at 0:45, 76% at 1:30, 97% from 3:00 — straight between',
  () => { const f = S.pullAgain, n = (x, v) => Math.abs(f(x) - v) < 1e-9; return [f && n(5, 0.08) && n(15, 0.08) && n(30, 0.2) && n(45, 0.32) && n(90, 0.76) && n(180, 0.97) && n(500, 0.97), f && [5, 30, 45, 67.5, 90, 135, 180, 500].map(x => +f(x).toFixed(3))]; });
T('R1 (guard) the season\'s shape of regulation goals: 61 minutes, all from 1 down to 0, never rising',
  () => { const A = S.NHL_SH_ALL; return [Array.isArray(A) && A.length === 61 && A[0] === 1 && A[60] === 0 && A.every((v, i) => !i || v <= A[i - 1]), A && A.length]; });
T('R1 (guard) nhlWalk gives the final margin of regulation (md): a distribution that adds to 1, whose mean is the walk\'s own goals — one up with 5:00 left',
  () => { const W = S.nhlWalk(3, 2, 300, 0.3 / 300, 0.32 / 300, null, null), md = W && W.md; if (!md) return [false, W && Object.keys(W)];
    let t = 0, mu = 0; for (const [z, q] of md) { t += q; mu += z * q; } const want = 0.3 + W.d[0] - (0.32 + W.d[1]); return [Math.abs(t - 1) < 1e-6 && Math.abs(mu - want) < 0.02, { t, mu, want }]; });

// one up with 10:00 left — the CAR @ UTA spot (2 seasons: the leader won by 2+ in 41.9% / 43.1% of such games; 1.69's panel said ~28%)
{
  const g = at(3, 2, 3, 10, 0), t = tp('Puck Line', 'BOS -1.5', 'BOS'), p = pr(t, g), q = pr(t, g, { noEn: true }), B = S.liveBase(rec, g);
  T('R1 (guard) one up with 10:00 left: the leader\'s −1.5 from the walk\'s own margin — about 40%, not the ~25% two Poissons gave', () => [p && p.p > 0.34 && p.p < 0.5, [pc(q), pc(p)]]);
  T('R1 (guard) … in 1.29\'s window, so the line carries en: the drift trigger prices it again without the pull — lower', () => [p && p.en && q && !q.en && q.p < p.p - 0.08 && B && B.md, [p && p.en, q && q.en, pc(q), pc(p)]]);
  const ml = pr(tp('Moneyline', 'BOS', 'BOS'), g), ot = pr(tp('Game to go to Overtime', 'Yes', 'game'), g), ml0 = pr(tp('Moneyline', 'BOS', 'BOS'), g, { noEn: true }), ot0 = pr(tp('Game to go to Overtime', 'Yes', 'game'), g, { noEn: true });
  T('R1 (guard) … the trailer\'s pull makes a tie likelier too: overtime up (the same walk; the leader to win down a few points at most)', () => [ot && ot0 && ml && ml0 && ot.p > ot0.p + 0.02 && ml.p <= ml0.p + 1e-9 && ml0.p - ml.p < 0.05, [pc(ot0), pc(ot), pc(ml0), pc(ml)]]);
  T('R1 (guard) the margin from the walk at every point of regulation (the 1st too); none with noMore', () => { const g1 = at(0, 0, 1, 15, 0), b = S.liveBase(rec, g1), n = S.liveBase(rec, g1, { noMore: true }); return [b && b.md instanceof Map && n && !n.md, [!!(b && b.md), !!(n && n.md)]]; });
}
// the play-offs keep 1.29's figures
{
  const gR = at(3, 2, 3, 2, 0), BR = S.liveBase(rec, gR), gP = at(3, 2, 3, 2, 0, { seasonType: 'post' }), BP = S.liveBase(rec, gP);
  T('R1 (guard) the play-offs keep 1.29\'s pull — the walk told so (nhw.post), the leader\'s goals into the empty net at 2:00 under the regular season\'s', () => [BP && BP.nhw && BP.nhw.post === true && BR && BR.nhw && !BR.nhw.post && BP.enE && BR.enE && BP.enE[0] < BR.enE[0] - 0.05, [BR && BR.enE, BP && BP.enE]]);
}
// a made-up game: 1.65.0 (e)'s walk, no margin of its own — but a stop point's / the path chart's (spAt), and Wait for the drop's (stw)
{
  const u = g => pr(tp('Total Goals', 'Under 5.5', 'game'), g);
  const gM = at(3, 2, 3, 9, 0, { madeUp: true }), BM = S.liveBase(rec, gM), uM = u(gM), gA = at(3, 2, 3, 9, 0, { madeUp: true, spAt: 1 }), BA = S.liveBase(rec, gA), uA = u(gA), gC = at(3, 2, 3, 9, 0), uC = u(gC);
  T('R1 (guard) a made-up game keeps 1.65.0 (e)\'s walk (no margin of the walk\'s); a stop point\'s checkpoint (spAt) is priced as the card', () => [BM && BM.en && !BM.md && BA && BA.md && uA && uC && uA.p === uC.p && uM && uM.p !== uC.p, [!!(BM && BM.md), !!(BA && BA.md), pc(uM), pc(uA), pc(uC)]]);
  const gS = at(3, 2, 3, 9, 0, { madeUp: true, stw: 1 }), BS = S.liveBase(rec, gS), uS = u(gS);
  T('C Wait for the drop\'s "after the next goal" game (stw) is priced as the card — the state walk, its margin, its joint (1.70.1 (n)\'s first build: 1.65.0 (e)\'s, 12 points off)', () => [BS && BS.md && Array.isArray(BS.J) && uS && uC && uS.p === uC.p, [pc(uS), pc(uC)]]);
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

// ─────────────────────────────── 1.70.1 (n) A. the 3rd walked by the game's state ───────────────────────────────
T('A the state\'s own rates (NHL_ST): seven states — level, up and down 1, 2, 3+ — over four stretches of the 3rd, measured with both goalies in: level games colder than the clock (all four under 1, the last 3 minutes 0.63), a side down 2 hotter early (1.21)',
  () => { const X = S.NHL_ST; const ok = X && ['E', 'L1', 'T1', 'L2', 'T2', 'L3', 'T3'].every(k => Array.isArray(X[k]) && X[k].length === 4 && X[k].every(v => v > 0.3 && v < 1.5)) && X.E.every(v => v < 1) && X.E[3] === 0.63 && X.T2[0] === 1.21 && S.NHL_ST_S.join() === '900,450,240,90';
    const j = S.nhlStAt && [S.nhlStAt(0, 1200), S.nhlStAt(0, 675), S.nhlStAt(0, 30), S.nhlStAt(-2, 1000), S.nhlStAt(5, 90), S.nhlStAt(3, 90)];
    return [ok && j && j[0] === X.E[0] && Math.abs(j[1] - (X.E[0] + X.E[1]) / 2) < 1e-12 && j[2] === X.E[3] && j[3] === X.T2[0] && j[4] === j[5], j]; });
{ // level with 3:00 left, an average reading (the reviewer's): two seasons' finals — overtime 83.8% / 81.1%, the game's Under (score + 1.5) 96.0 / 91.5
  const avg = REC(3.105, 3.2085), g = at(2, 2, 3, 3, 0), ot = pr(tp('Game to go to Overtime', 'Yes', 'game'), g, undefined, avg), un = pr(tp('Total Goals', 'Under 5.5', 'game'), g, undefined, avg), dr = pr(tp('Regulation Result', 'Draw', 'game'), g, undefined, avg);
  T('A level 2-2 with 3:00 left: overtime 80–86% (the finals 83.8 / 81.1; 1.70.1 (n)\'s first build 88.8), the game\'s Under 5.5 88–96% (96.0 / 91.5; 1.70.1 (n)\'s first build 98.4), the 3-way\'s draw the overtime\'s own', () => [ot && un && dr && ot.p > 0.8 && ot.p < 0.86 && un.p > 0.88 && un.p < 0.96 && Math.abs(dr.p - ot.p) < 1e-9, [pc(ot), pc(un), pc(dr)]]);
}
{ // a goal never raises an Under on the game's total (the reviewer's 1,443 cases on 1.70.1 (n)'s first build, up to 4.67 points)
  const r = REC(2.4, 3.6), u = (a, h) => pv(pr(tp('Total Goals', 'Under 3.5', 'game'), at(a, h, 3, 3, 0), undefined, r)), x0 = u(1, 0), x1 = u(1, 1);
  T('A the reviewer\'s case: 2.4 / 3.6, 1-0 → 1-1 with 3:00 left, Under 3.5 comes down (1.70.1 (n)\'s first build: 95.9 → 98.5)', () => [x0 != null && x1 != null && x1 < x0 - 0.02, [x0, x1]]);
  let n = 0; const bad = [];
  for (const rr of [REC(2.9, 3.2), REC(2.4, 3.6)]) for (const sx of [1200, 600, 360, 180, 90, 45]) for (let a = 0; a <= 4; a++) for (let h = 0; h <= 4; h++) for (const k of [1, 2, 3]) {
    const t = tp('Total Goals', `Under ${a + h + k + 0.5}`, 'game'), p0 = pv(S.trackPick(t, false, rr, set(S, Gs(a, h, sx)), []));
    for (const [da, dh] of [[1, 0], [0, 1]]) { const p1 = pv(S.trackPick(t, false, rr, set(S, Gs(a + da, h + dh, sx)), [])); n++; if (p0 != null && p1 != null && p1 > p0 + 0.0025) bad.push(`${rr.pred.projected_points.away}/${rr.pred.projected_points.home} ${sx}s ${a}-${h}→${a + da}-${h + dh} Under ${a + h + k + 0.5}: ${(p0 * 100).toFixed(2)} → ${(p1 * 100).toFixed(2)}`); }
  }
  T(`A (monotone) a goal never raises an Under on the game's total by a quarter of a point or more — ${n} pairs, the 3rd's 20:00 to 0:45, scores to 4-4, lines s + 1.5 to s + 3.5, two readings (the down-3 pull's lift: under a tenth)`, () => [!bad.length, bad.slice(0, 6)]);
}
{ // the overtime a level end brings, at every point of regulation (1.70.1 (n)'s first build R2's, kept)
  const g = at(1, 1, 2, 10, 0), u = pr(tp('Total Goals', 'Under 2.5', 'game'), g), o = pr(tp('Total Goals', 'Over 4.5', 'game'), g);
  T('A (guard) 1-1 at the 2nd\'s 10:00: Under 2.5 can\'t win — a level end brings overtime\'s goal or the shoot-out\'s — yet isn\'t settled: the ✗ waits for the final, the score itself hasn\'t lost it', () => [u && u.p < 0.005 && !u.done && o && o.p > 0.5 && o.p < 0.95, [pc(u), u && u.done, pc(o)]]);
  const RO = { ...rec, rowOf: '2', rowPts: { away: 1, home: 1 } }, BR = S.liveBase(RO, at(1, 1, 2, 10, 0));
  T('A (guard) a period priced as a game of its own (readAsPicks\' own(): rowOf) — no walk, no margin, no overtime of its own', () => [BR && !BR.ox && !BR.md && !BR.en, BR && [BR.ox, !!BR.md, BR.en]]);
  const live = { ...rec, live: { away: 1, home: 1, period: '2nd', pnum: 2, clock: '10:00' }, frac: 0.5, fracRaw: 0.5, pred: { ...rec.pred, projected_points: { away: 2.4, home: 2.5 } } }, BL = S.liveBase(live, g);
  T('A (guard) an in-game reading made at that very moment: its own rest, walked from its moment (the season\'s shape there is 1)', () => [BL && Math.abs(BL.ra - 1.4) < 1e-4 && Math.abs(BL.rh - 1.5) < 1e-4, BL && [BL.ra, BL.rh]]);
}
{ // the clock alone never lowers an Under at a fixed score
  const bad = [];
  for (const [a, h] of [[0, 0], [1, 1], [2, 2], [2, 1], [1, 2], [3, 1], [2, 3]]) for (const k of [0, 1, 2]) {
    const t = tp('Total Goals', `Under ${a + h + k + 0.5}`, 'game'); let last = null;
    for (let T0 = 2400; T0 <= 3570; T0 += 15) { const left = 3600 - T0, g = at(a, h, 3, Math.floor(left / 60), left % 60), p = pv(pr(t, g));
      if (p != null && last != null && p < last.p - 1e-9) bad.push(`${a}-${h} Under ${a + h + k + 0.5} ${Math.floor(last.left / 60)}:${String(last.left % 60).padStart(2, '0')} → ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}: ${(last.p * 100).toFixed(2)} → ${(p * 100).toFixed(2)}`);
      if (p != null) last = { p, left }; }
  }
  T('A (guard, monotone) the 3rd\'s clock alone never lowers an Under at a fixed score — seven scores, three lines each, every 15 s', () => [!bad.length, bad.slice(0, 6)]);
}

// ─────────────────────────────── B. the Projections tab's parts add up to the Final ───────────────────────────────
{
  const pp = ['P1', 'P2', 'P3'].map(p => ({ period: p, away: 2.9 / 3, home: 3.2 / 3 })), r = REC(2.9, 3.2, pp);
  const rows = l => l.map(([x, y], j) => ({ label: ['1st', '2nd', '3rd'][j], sequence: j + 1, awayTeamScore: x, homeTeamScore: y }));
  const sums = (g, rw) => { set(S, g, rows(rw)); const P = S.projLive(r); if (!P) return null; const ps = pp.map(x => P.part(x)), fin = P.fin; const sum = i => ps.reduce((s0, p) => s0 + (p.state === 'done' ? p.got[i] : p.state === 'live' ? p.have[i] + p.more[i] : NaN), 0); return { parts: [sum(0), sum(1)], fin: [fin.have[0] + fin.more[0], fin.have[1] + fin.more[1]] }; };
  const x = sums(G(2, 1, 3, 8, 0), [[1, 0], [0, 1], [1, 0]]), y = sums(G(1, 1, 3, 5, 0), [[1, 0], [0, 1], [0, 0]]);
  const eq = z => z && Math.abs(z.parts[0] - z.fin[0]) < 1e-9 && Math.abs(z.parts[1] - z.fin[1]) < 1e-9;
  // (1.84.0: level in the 3rd the Final holds the one goal that game still has — 1.70.5's floor —, and that goal may be overtime's: the 3rd period's
  //  row stands at the walk's own rest, as a 3rd period's card does, and the parts are that goal short of the Final — `lv3`; before, the row held it)
  const lv3 = (z, g) => { if (!z || +g.awayTeamScore !== +g.homeTeamScore || +g.period !== 3) return null; const B = S.liveBase(r, g); return Math.abs(z.parts[0] + z.parts[1] + Math.max(0, 1 - B.ra - B.rh) - z.fin[0] - z.fin[1]) < 1e-6 && Math.abs(z.parts[0] - 1 - B.ra) < 1e-6; };
  T('B the 3rd at 8:00, 2-1: the parts add up to the Final — the 3rd being played takes the walk\'s whole rest (1.70.1 (n)\'s first build: 2.589 / 1.361 against 2.714 / 1.499); at 5:00, 1-1, all but the one goal a level game still holds (1.84.0)', () => [eq(x) && lv3(y, G(1, 1, 3, 5, 0)), [x, y]]);
  // (N2 of 1.70.1 (n)'s re-review) before the 3rd too: a part still to come is the walk's share of the Final's rest (proj), never the
  // reading's own number beside a Final the walk moved — 169043d's 3-0 with 10:00 left in the 2nd: 2 + 1 + 0.476 + 0.967 = 4.443 against 4.595
  const sums2 = (g, rw) => { set(S, g, rows(rw)); const P = S.projLive(r); if (!P) return null; const ps = pp.map(x => P.part(x)), fin = P.fin;
    const sum = i => ps.reduce((s0, p, j) => s0 + (p.state === 'done' ? p.got[i] : p.state === 'live' ? p.have[i] + p.more[i] : p.proj && Number.isFinite(p.proj[i]) ? p.proj[i] : +pp[j][i ? 'home' : 'away']), 0);
    return { parts: [sum(0), sum(1)], fin: [fin.have[0] + fin.more[0], fin.have[1] + fin.more[1]], st: ps.map(p => p.state).join('/') }; };
  const N2 = [['2nd 10:00 3-0', G(3, 0, 2, 10, 0), [[2, 0], [1, 0]]], ['2nd 10:00 1-1', G(1, 1, 2, 10, 0), [[1, 0], [0, 1]]], ['1st 10:00 0-0', G(0, 0, 1, 10, 0), [[0, 0]]], ['1st 10:00 1-0', G(1, 0, 1, 10, 0), [[1, 0]]],
    ['1st 1:40 2-1', G(2, 1, 1, 1, 40), [[2, 1]]], ['2nd 5:00 0-0', G(0, 0, 2, 5, 0), [[0, 0], [0, 0]]], ['2nd 1:40 2-2', G(2, 2, 2, 1, 40), [[1, 1], [1, 1]]], ['3rd 11:40 2-1', G(2, 1, 3, 11, 40), [[1, 0], [1, 1], [0, 0]]], ['3rd 5:00 1-1', G(1, 1, 3, 5, 0), [[1, 0], [0, 1], [0, 0]]]].map(([k, g, rw]) => [k, sums2(g, rw)]);
  const gap = z => (z ? Math.max(Math.abs(z.parts[0] - z.fin[0]), Math.abs(z.parts[1] - z.fin[1])) : Infinity), W = N2.reduce((m, [k, z]) => Math.max(m, k === '3rd 5:00 1-1' ? (lv3(z, G(1, 1, 3, 5, 0)) ? 0 : Infinity) : gap(z)), 0); // (1.84.0: lv3)
  T('B (N2) the 1st, 2nd and 3rd at several scores — 3-0 and 1-1 with 10:00 left in the 2nd among them: the parts played, the part being played and the parts to come add up to the Final (169043d: off by up to 0.15)', () => [W < 1e-6 && N2.every(([, z]) => z), N2.map(([k, z]) => `${k}: ${z ? `${z.parts.map(v => v.toFixed(3)).join('/')} vs ${z.fin.map(v => v.toFixed(3)).join('/')}` : 'none'}`)]);
  const nx = N2[0][1] && (() => { set(S, G(3, 0, 2, 10, 0), rows([[2, 0], [1, 0]])); const P = S.projLive(r); return P && P.part(pp[2]); })();
  T('B (N2) … the 3rd still to come at 3-0 with 10:00 left in the 2nd: the walk\'s share — its own number on the part, the reading\'s in its title', () => [nx && nx.state === 'next' && Array.isArray(nx.proj) && nx.proj.every(Number.isFinite) && Math.abs(nx.proj[0] - 2.9 / 3) > 1e-3, nx]);
  // (N2a: the Final's title said the parts may not add up to it — stale for the NHL, where they now do but for the rounding of what is shown)
  const fh = (() => { try { set(S, G(3, 0, 2, 10, 0), rows([[2, 0], [1, 0]])); return S.gameProjHtml(r.pred, r) || ''; } catch (e) { return `threw: ${e.message}`; } })(), ft = (fh.match(/title="the reading: [^"]*— the parts [^"]*"/g) || []);
  T('B (N2a) the Final\'s title in the NHL: the parts add up to it, the parts as shown off it by the rounding alone — never "may not add up" (e77ddc3: may not add up)', () => [ft.length === 2 && ft.every(x => /the parts add up to it/.test(x) && /rounding alone/.test(x) && !/may not add up/.test(x)), ft]);
}

// ─────────────────────────────── C. Wait for the drop's "after the next goal" ───────────────────────────────
{ // 3-1 with 10:00 left, Under 5.5: the plan names when the next goal is due and the under to take right after it — by the card's own prices
  const r = REC(2.9, 3.2), g = set(S, Gs(3, 1, 600)), t = { market: 'Total Goals', pick: 'Under 5.5', team: 'game', confidence: 60, reason: 'r' };
  let pl = null; try { pl = S.scalpPlan(t, r, true); } catch (e) { pl = { err: e.message }; }
  const m0 = S.trackPick(t, false, r, g, [])?.nums?.more; let lo = 0, hi = 600;
  for (let i = 0; i < 30 && Number.isFinite(m0); i++) { const m = (lo + hi) / 2, x = S.trackPick(t, false, r, Gs(3, 1, m), []); if (m0 - x.nums.more >= Math.LN2) lo = m; else hi = m; } // (the latest moment by which, at the card's own rate, one more goal is likelier than not)
  const due = Math.round(60 - lo / 60), da = 0, dh = 1; // (the plan's next goal goes to the side the reading favours: TOR)
  let want = null; for (let k = 0; k <= 4 && !want; k++) { const L = 5.5 + k, c = S.trackPick({ ...t, pick: `Under ${L}` }, false, r, Gs(3 + da, 1 + dh, Math.max(1, Math.round(lo))), []); if (c && c.p >= 0.85) want = { L, c: Math.round(c.p * 100) }; }
  set(S, g);
  T('C 3-1 with 10:00 left, Under 5.5: the plan\'s next goal and the under to take after it are the card\'s own — its due minute and line from the card\'s prices (1.70.1 (n)\'s first build: priced on 1.65.0 (e)\'s maths, Under 6.5 at 90% where the card has it at 77%)', () => [pl && !pl.err && want && pl.min === due && pl.L === want.L && Math.abs(pl.c - want.c) <= 1, [pl && { min: pl.min, L: pl.L, c: pl.c }, { due, ...want }]]);
}

// ─────────────────────────────── D. a goalie's goals against: one rest ───────────────────────────────
{
  T('D nhlGaDist: at a level end with nothing more in regulation, the other side\'s overtime goal — half of NHL_OT_GOAL in the regular season, half in the play-offs', () => { const B = { J: [[0, 0, 1]], a: 2, h: 2, enE: [0, 0] }, D = S.nhlGaDist && S.nhlGaDist(B, 0, false), P = S.nhlGaDist && S.nhlGaDist(B, 0, true), q = S.NHL_OT_GOAL / 2;
    return [D && P && Math.abs(D.get(1) - q) < 1e-12 && Math.abs(D.get(0) - (1 - q)) < 1e-12 && Math.abs(P.get(1) - 0.5) < 1e-12 && S.NHL_OT_GOAL > 0.5 && S.NHL_OT_GOAL < 0.65, D && [...D], P && [...P]]; });
  // (N3 of 1.70.1 (n)'s re-review) the regular season's overtime measured: 207 of 326 level ends decided in it (2025-26), 80 of 124 (2026-27)
  T('D (N3) the overtime\'s rate measured: about 64 in 100 level overtimes decided in it (1.29\'s 0.17: 57.3%) — the shoot-out about 36 in 100', () => [S.NHL_OT_RATE > 0.19 && S.NHL_OT_RATE < 0.215 && Math.abs(S.NHL_OT_GOAL - (1 - Math.exp(-S.NHL_OT_RATE * 5))) < 1e-12 && S.NHL_OT_GOAL > 0.625 && S.NHL_OT_GOAL < 0.655, [S.NHL_OT_RATE, S.NHL_OT_GOAL]]);
  {
    const so = (g, r = rec) => pr(tp('Game Decided by Shootout', 'Yes', 'game'), g, undefined, r), ov = (g, r = rec) => pr(tp('Game to go to Overtime', 'Yes', 'game'), g, undefined, r), e5 = Math.exp(-0.203 * 5);
    const cells = [['2-2 at 10:00', at(2, 2, 3, 10, 0)], ['2-2 at 0:30', at(2, 2, 3, 0, 30)], ['1-2 at 3:00', at(1, 2, 3, 3, 0)], ['1-1 in the 2nd', at(1, 1, 2, 12, 0)]].map(([k, g]) => [k, pv(so(g)), pv(ov(g))]);
    const e3 = at(2, 2, 3, 0, 0, { periodName: 'End 3rd' }), s3 = pv(so(e3)), o2 = at(2, 2, 4, 2, 0, { periodName: 'OT' }), s2 = pv(so(o2));
    T('D (N3) the shoot-out question: a level end with no goal in the overtime — never more than the overtime, the overtime\'s own chance times the measured 36 in 100 (level at "End 3rd": 36.2%, 1.29: 42.7%; 2:00 left in the overtime: 66.6%)',
      () => [cells.every(([, a, b]) => Number.isFinite(a) && Number.isFinite(b) && a <= b + 1e-9 && Math.abs(a - b * e5) < 0.004) && Math.abs(s3 - e5) < 0.002 && Math.abs(s2 - Math.exp(-0.203 * 2)) < 0.002, { cells, s3, s2 }]);
    const wl = { player: 'Joseph Woll', team: 'TOR', market: 'Goals Against', line: '2.5', pick: 'under', projection: 2.9, range_low: 1, range_high: 5, confidence: 70, reason: 'r' };
    const bxG = [{ player: { displayName: 'Joseph Woll', position: 'G' }, teamId: 2, statValues: [{ label: 'sv/s', value: '28/30' }, { label: 'ga', value: '2' }, { label: 'toi', value: '58:00' }] }];
    const rW = { ...REC(), pred: { ...REC().pred, player_props: [wl] } }, wa = (g, r = rW) => { S.cur.liveBox = bxG; const x = S.trackPick(wl, true, r, g, bxG); S.cur.liveBox = []; return x; };
    const w1 = wa(at(2, 2, 3, 0, 1)), wE = wa(at(2, 2, 3, 0, 0, { periodName: 'End 3rd' })), wO = wa(at(2, 2, 4, 2, 0, { periodName: 'OT' })), wP = wa(at(2, 2, 3, 0, 0, { periodName: 'End 3rd', seasonType: 'postseason' }));
    T('D (N3) Woll on 2 at 2-2: his Under 2.5 a second before the end, at "End 3rd" and in the overtime — half the overtime\'s goal on him, the same either side of the end (68.1%; 1.29\'s Poisson at "End 3rd" said 85.3, 0:01 71.3), 2:00 into it 83.3%, the play-offs\' 50',
      () => { const q = 1 - S.NHL_OT_GOAL / 2; return [w1 && wE && wO && wP && Math.abs(wE.p - q) < 1e-6 && Math.abs(w1.p - wE.p) < 0.01 && Math.abs(wO.p - (1 - 0.5 * (1 - Math.exp(-S.NHL_OT_RATE * 2)))) < 1e-6 && Math.abs(wP.p - 0.5) < 1e-6, [pc(w1), pc(wE), pc(wO), pc(wP)]]; });
  }
  T('D nhlGaDist: his empty net only where the other side ends ahead — 2-3 with one more of TOR\'s into it (enE 1): BOS\'s goalie on no more', () => { const B = { J: [[0, 1, 1]], a: 2, h: 3, enE: [0, 1] }, D = S.nhlGaDist && S.nhlGaDist(B, 1, false); return [D && Math.abs((D.get(0) || 0) - 1) < 1e-12, D && [...D]]; });
  const SN = ['sgpBuild', 'sgpSim', 'sgpSimFor', 'sgpVar', 'sgpLeg', 'sgpPrice', 'sgpPrep', 'sgpMdReg', 'supportOf', 'trackPick', 'tagBets', 'genLines', 'genPred', 'cur', 'fracLeftRaw', 'goalCurve', 'liveBase'];
  const X = load(SN, { settings: { minConf: 60, learn: true } }), { FX, moment, build } = require('./_sgp_fx')(X, 60);
  let R = null; try {
    const m = moment(FX.nhl(), 0.1), b = build(X, m), sim = X.sgpSim({ ...m.rec, gen: b.gen, at: b.saved.at, label: b.saved.label }, b.out.prep), B = b.out.prep.base; // (3-3 with 6:00 left, Woll on 2)
    const ga = X.sgpVar(sim, 'pl:joseph woll:ga'), N = ga && ga.v.length, t = { player: 'Joseph Woll', team: 'TOR', market: 'Goals Against', line: '2.5', pick: 'under', projection: 2.9, range_low: 1, range_high: 5, confidence: 70, reason: 'r' };
    let k = 0, s = 0; for (let i = 0; i < N; i++) { if (ga.v[i] < 2.5) k++; s += ga.v[i]; }
    const st = X.trackPick(t, true, m.rec, m.game, m.box), sup = X.supportOf(t, true, null, m.rec, m.game, m.box, true);
    R = { score: `${m.game.awayTeamScore}-${m.game.homeTeamScore}`, at0: ga && ga.at0, sim: N ? (100 * k) / N : null, tr: st && st.p * 100, sup, mean: N ? s / N - (ga.at0 || 0) : null, ra: +B.ra, J: Array.isArray(B.J) };
  } catch (e) { R = { err: e.message }; }
  T('D 3-3 with 6:00 left, Woll on 2: his Under 2.5 — the card, its support and the combos one price, within a point, under 70 (the finals: no goal on him, overtime counted, 58.1%; 1.70.1 (n)\'s first build: the card 74.1, the combos 82.7)', () => [R && !R.err && R.J && Math.abs(R.sim - R.tr) <= 1 && Math.abs(R.sup - R.tr) < 1e-6 && R.tr < 70 && R.tr > 50, R]);
}

// ─────────────────────────────── E. the drift trigger compares the card's own price ───────────────────────────────
{
  const r = REC(2.9, 3.2), t = tp('Puck Line', 'TOR -1.5', 'TOR'), x = pr(t, at(1, 2, 2, 5, 0), undefined, r), y = pr(t, at(1, 2, 3, 9, 0), undefined, r), z = pr(tp('Total Goals', 'Over 4.5', 'game'), at(1, 1, 3, 12, 0), undefined, r), w = pr(tp('Puck Line', 'BOS -1.5', 'BOS'), at(3, 0, 3, 9, 0), undefined, r);
  T('E TOR −1.5 at 1-2 in the 2nd\'s 5:00, level in the 3rd\'s 12:00, three up with 9:00 left: no en — the drift trigger compares the card\'s own price (1.70.1 (n)\'s first build: en all game, 7 points early)', () => [x && !x.en && z && !z.en && w && !w.en, [x && x.en, z && z.en, w && w.en]]);
  T('E (guard) … one goal in it with 9:00 left — 1.29\'s window: en, priced again without the pull', () => [y && y.en, y && y.en]);
}

// ─────────────────────────────── F. the words ───────────────────────────────
T('F4 "Wait for the drop" for a line that can\'t lose: the nearest line at the bar can\'t lose now by the reading\'s numbers — never "no line still open reaches 85% … the nearest that does … can\'t lose now"',
  () => [!/no line still open reaches \$\{TB\}% by the reading's numbers now — the nearest that does \(\$\{side\} \$\{tg\.L\}\) \$\{tg\.sure \? 'can\\'t lose now by them'/.test(SRC) && /the nearest line at \$\{TB\}%\+ \(\$\{side\} \$\{tg\.L\}\) can't lose now by the reading's numbers — nothing to wait for/.test(SRC), '']);
{ // a line that can't lose is no line to wait for (1.58.2's rule for a line already won): the NHL's next Over at a level score
  const W = load(['scalpTarget', 'cur', 'trackPick', 'settings'], { settings: { minConf: 60, totalsHigh: true } });
  Object.assign(W.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 70 }, key: 'nhl:70', preds: { pre: rec }, data: rec });
  const tw = (a, h, per, m, up = 3, pc = 40) => { const g = G(a, h, per, m, 0); Object.assign(W.cur, { game: g, livePeriods: [], liveBox: [], liveTeamBox: [], boxAt: Date.now(), finalBox: null }); let x = null; try { x = W.scalpTarget(tp('Total Goals', `Over ${a + h + up + 0.5}`, 'game'), rec, pc, true); } catch (e) { x = { err: e.message }; } return x; };
  const x1 = tw(1, 1, 2, 13), x2 = tw(2, 1, 3, 4, 2, 3); // (1.84.16: Over 5.5 at 2-1 with 4:00 left at its own 3%, not at 40% — a card 37 points over its own price made Over 4.5 an 88% line, which only the range rule had skipped —; at 1-1 the nearest Over at 85% is Over 2.5, which can't lose — sure, as x1: the likely range no longer skips it, the owner's "Yes to all eight")
  T('F (guard) "Wait for the drop" names no line that can\'t lose: 1-1 in the 2nd, the next Over is certain (a level end brings overtime\'s goal or the shoot-out\'s) — none, said as such (sure)', () => [x1 && x1.none && x1.won && x1.sure && !(x1.c >= 100), x1]);
  T('F (guard) … a line the score has already won is still said won (2-1 with 4:00 left: Over 2.5), never sure', () => [x2 && x2.none && x2.won && !x2.sure && x2.L === 2.5, x2]);
}

// ─────────────────────────────── N4 of its re-review. the band test between redraws ───────────────────────────────
{ // (lvlTick: a level line's cut, kept in game seconds by the walk's own inputs — its rest is no rate × the time left, so the old key
  //  moved at every redraw and every level line was bisected afresh; the bisect walks at whole seconds, so nothing it walked becomes a
  //  later redraw's price — 169043d: up to 1e-4)
  const lines = [['Total Goals', 'Under 5.5', 'game'], ['Total Goals', 'Over 4.5', 'game'], ['Moneyline', 'TOR', 'TOR'], ['Puck Line', 'TOR -1.5', 'TOR'], ['Game to go to Overtime', 'Yes', 'game'], ['TOR Team Total', 'Over 2.5', 'TOR'], ['3rd Period Total Goals', 'Under 1.5', 'game']];
  const r = REC(2.9, 3.2), px = (W, g, cut) => lines.map(([m, p, tm]) => { set(W, g); const x = W.trackPick(tp(m, p, tm), false, r, g, []); const c = cut && x && x.nums && typeof x.nums.lvlCut === 'function' ? x.nums.lvlCut() : null; return { p: x && x.p, c }; });
  let worst = 0, n = 0; const bad = [];
  for (const [sx, a] of [[2100, 1], [600, 2], [300, 1], [180, 2]]) for (const k of [3, 17, 41, 77, 130]) {
    const A = mk(), B = mk(), p0 = px(A, Gs(a, a, sx - k), false); px(B, Gs(a, a, sx), true); const p1 = px(B, Gs(a, a, sx - k), false);
    p0.forEach((v, i) => { n++; const d = Math.abs(v.p - p1[i].p); if (!(d < 1e-12)) bad.push(`${a}-${a} ${sx - k}s ${lines[i][1]}: ${d.toExponential(2)}`); worst = Math.max(worst, d || 0); });
  }
  T(`N4 a price is the same whatever level lines' cuts were asked before it — ${n} prices, 1-1 and 2-2 from the 2nd's 5:00 to 0:50 left, cuts asked 3 s to 2:10 earlier (169043d: up to 1e-4)`, () => [!bad.length && n === 140, bad.slice(0, 4)]);
  const W = mk(); let kept = 0, same = 0, far = 0;
  let prev = null;
  for (let s = 0; s < 20; s++) { const sx = 300 - 2 * s, q = px(W, Gs(2, 2, sx), true), cut = q.map(x => (x.c && x.c.lvc != null ? x.c.lvc * sx : null)); kept += cut.filter(v => v != null).length; if (prev) prev.forEach((v, i) => { if (v != null && cut[i] != null) { same++; if (Math.abs(v - cut[i]) > 1.5) far++; } }); prev = cut; }
  T('N4 (guard) 2-2 from 5:00 left, a redraw every 2 s: a level line\'s cut — where the band it draws drops — stays put on the clock (within the bisect\'s 1.5 s)', () => [kept > 20 && same > 20 && !far, { kept, same, far }]);
  // (N4a of its re-review: each kept cut against a fresh tab's bisect of the same moment — a fresh instance of the script —, not only
  //  against the cut kept a redraw before: a kept cut within the bisect's 1.5 s of the fresh one, a kept floor — the band held at least
  //  that far — never past where a fresh bisect drops it, and the two agreeing on whether there is a cut at all)
  const cutOf = (Wx, g) => lines.map(([m, p, tm]) => { set(Wx, g); const x = Wx.trackPick(tp(m, p, tm), false, r, g, []); const c = x && x.nums && typeof x.nums.lvlCut === 'function' ? x.nums.lvlCut() : null; const sx = +g.timeRemainingMinutes * 60 + +g.timeRemainingSeconds + (3 - g.period) * 1200; return c ? (c.lvc != null ? ['c', c.lvc * sx] : c.lvf != null ? ['f', c.lvf * sx] : null) : null; });
  const fr = { n: 0, cc: 0, viol: [], worst: 0 };
  for (const [a, S0, N] of [[2, 300, 60], [1, 180, 45]]) { const Wk = mk();
    for (let s = 0; s < N; s++) { const sx = S0 - 2 * s; if (sx < 5) break; const g = Gs(a, a, sx), k = cutOf(Wk, g); if (s % 5) continue; const f = cutOf(mk(), g);
      k.forEach((v, i) => { const u = f[i]; if (!v && !u) return; fr.n++; const at = `${a}-${a} ${sx}s ${lines[i][1]} kept ${JSON.stringify(v)} fresh ${JSON.stringify(u)}`;
        if (v && u && v[0] === 'c' && u[0] === 'c') { fr.cc++; const d = Math.abs(v[1] - u[1]); fr.worst = Math.max(fr.worst, d); if (d > 1.5) fr.viol.push(at); return; }
        if (!v || !u || (v[0] === 'f' && u[0] === 'c' && u[1] > v[1] + 1.5)) fr.viol.push(at); }); } }
  T(`N4a (guard) a kept cut against a fresh tab's own bisect of the same moment — 2-2 from 5:00 and 1-1 from 3:00 left, a redraw every 2 s, compared every 10 s: within 1.5 s, a kept floor never past a fresh cut, both or neither (${fr.n} compared, ${fr.cc} cut against cut, the widest ${fr.worst.toFixed(2)} s)`, () => [fr.n > 30 && fr.cc > 10 && !fr.viol.length, fr.viol.slice(0, 4)]);
}

// ─────────────────────────────── N4b of its re-review. a made-up game's fractional moment and the walk's memo ───────────────────────────────
{ // (the walks are kept by the whole second they are walked from — ENW_MEMO, NHQ_MEMO —; a made-up game's moment can be fractional — Wait
  //  for the drop's after-the-next-goal game (stw) from scalpPlan's bisect, a stop point's checkpoint, the path chart's —, and it used to be
  //  walked at its fraction and kept under the whole second: the live card at that second then read the fractional walk. e77ddc3: a made-up
  //  game at 312.4 s moved the card at 312 s by 1.8e-4, and a plan from 2:30 at 2-3 the card at 0:37 by 1.2e-3. Now walked at the second.)
  const r = REC(2.9, 3.2), u55 = tp('Total Goals', 'Under 5.5', 'game'), u65 = tp('Total Goals', 'Under 6.5', 'game'), px = (W, t, g) => { set(W, g); const x = W.trackPick(t, false, r, g, []); return x && x.p; };
  const A = mk(), B = mk(), pA = px(A, u55, Gs(3, 1, 312)), g0 = set(B, Gs(3, 1, 312));
  B.trackPick(u55, false, r, { ...g0, madeUp: true, kickoff: false, fracKnown: 312.4 / 3600, stw: 1 }, []);
  const pB = px(B, u55, Gs(3, 1, 312));
  T('N4b a made-up game at 312.4 s left (Wait for the drop\'s after-the-next-goal game) leaves the live card at 312 s as a fresh tab prices it — 3-1, Under 5.5, within 1e-9 (e77ddc3: 1.8e-4 apart)', () => [Number.isFinite(pA) && Math.abs(pA - pB) < 1e-9, [pA, pB]]);
  const C = mk(), D = mk(); set(C, Gs(2, 3, 150)); let pl = null; try { pl = C.scalpPlan(u65, r, true); } catch (e) { pl = { err: e.message }; }
  let worst = 0, wAt = null, n = 0; for (let sx = 150; sx >= 1; sx--) { const a = px(C, u65, Gs(2, 3, sx)), b = px(D, u65, Gs(2, 3, sx)); if (!Number.isFinite(a) || !Number.isFinite(b)) continue; n++; const d = Math.abs(a - b); if (d > worst) { worst = d; wAt = sx; } }
  T('N4b after Wait for the drop plans an Under 6.5 from 2:30 left at 2-3, the live card at every second to the end is a fresh tab\'s, within 1e-9 (e77ddc3: 1.2e-3 apart at 0:37)', () => [pl && !pl.err && n > 140 && worst < 1e-9, { plan: pl && (pl.min ?? pl.err), n, worst, at: wAt }]);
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
    () => [/^Games like this: the 1st half ran 22 under the pre-game reading's pace \(95 against 117\.2, its total × the 1st half's usual share\)\. It doesn't carry — in past games 18\+ under their expected pace at the half \(23\.2 under on average\), the 2nd half went back to the usual pace: 1\.5 under it, against 0\.5 under in all games \(NBA, 2025-26 and this season, 120 games; their pace expected from each side's own scoring before, not a reading\)\.$/.test(h1), h1]);
  T('F8 the bands are said against a pace expected from each side\'s own scoring — the stand-in they were measured against — never as against a reading like this one (1.70.1 (n)\'s first build: "in games 18+ under at the half")', () => [/in past games 18\+ under their expected pace at the half/.test(h1) && /not a reading\)\.$/.test(h1), h1]);
  let lt = null; try { lt = S4.ladTot(nba); } catch { lt = null; }
  const ht = lt && lt.html || '', iH = ht.indexOf('lhd'), iG = ht.indexOf('lglk'), iB = ht.indexOf('class="lr');
  T('R4 … on the Total tile in play, under its head, after its lines, in the tile\'s "▸ N more" (1.70.10 (b): the over / under lines right under the head — the owner\'s "zero … buried primary numbers" — and the context rows folded; was under the head and above the lines)', () => [iH >= 0 && iG > iH && iB > iH && iG > iB && ht.lastIndexOf('class="exw" hidden', iG) > iB, [iH, iG, iB]]);
  on('nba', G4('nba', 64, 65, 3, 6, 0), rows([22, 25], [23, 25], [19, 15], null), nba);
  T('R4 … through the 2nd half, from Real\'s rows of the 1st (a row after it filled in)', () => [/ran 22 under/.test(L('nba', nba)), L('nba', nba)]);
  on('nba', G4('nba', 74, 79, 2, 0, 0, { periodName: 'Half' }), rows([37, 40], [37, 39], null, null), nba);
  const ov = L('nba', nba);
  T('R4 … a 1st half far over its pace says over, with its own band', () => [/ran 36 over/.test(ov) && /in past games 18\+ over their expected pace at the half \(23\.6 over on average\), the 2nd half went back to the usual pace: 0\.9 under it/.test(ov) && /97 games/.test(ov), ov]);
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
    () => [/the 1st half ran 17 under the pre-game reading's pace \(53 against 69\.8, its total × the 1st half's usual share\)\. About a fifth of it carries — in past games 15\.8\+ under their expected pace at the half \(20\.4 under on average\), the 2nd half ran 5\.5 under that pace, against 1\.2 under in all games \(men's college, this season, 108 games; their pace expected from each side's own scoring before, not a reading\)\.$/.test(c0)
      && c1 === `${c0} The lines above lean that way already: they learn the pace from the game since the reading.`, [c0, c1]]);
  // the NFL: 24-21 with its own halves (13 + 10 = 23), 3-0 into the 3rd — 20 under
  const nf = R4('nfl', 24, 21, [{ period: 'Q1', away: 7, home: 5 }, { period: 'Q2', away: 6, home: 5 }]);
  on('nfl', G4('nfl', 3, 0, 3, 15, 0), rows([3, 0], [0, 0], [0, 0], null), nf);
  const f0 = L('nfl', nf);
  T('R4 the NFL: it doesn\'t carry — from 1.5 × 9 points off at the half (the 2+ sd bands too thin to quote)', () => [/^Games like this: the 1st half ran 20 under the pre-game reading's pace \(3 against 23\.0\)\. It doesn't carry — in past games 13\.5\+ under their expected pace at the half \(16\.3 under on average\), the 2nd half went back to the usual pace: 1\.9 under it, against level in all games \(NFL, 2025 and this season, 23 games — a small sample; their pace expected from each side's own scoring before, not a reading\)\.$/.test(f0), f0]);
  T('F8 the NFL\'s all games at +0.05 is level, never "0.1 over", and its 23 games are said to be a small sample', () => [/against level in all games/.test(f0) && !/0\.1 over/.test(f0) && /23 games — a small sample/.test(f0), f0]);

  // the NHL — CAR @ UTA itself: 0-1 after two, 18 + 21 shots on goal (4.1 at the league's 10.5%) — 3.1 short
  const hk = R4('nhl', 2.9, 3.1);
  on('nhl', G4('nhl', 0, 1, 2, 0, 0, { periodName: '2nd' }), rows([0, 0], [0, 1], null), hk, { tb: TB(18, 21) });
  const k0 = L('nhl', hk);
  T('R4 the NHL, CAR @ UTA at the 2nd intermission (0-1 on 39 shots): goals short of the shots don\'t carry — games like it scored 2.17 more against 2.15 in all games',
    () => [/^Games like this: 1 goal on 39 shots on goal — 3\.1 short of the league's 10\.5% of them\. It doesn't carry — after two periods, games 2\+ goals short of their shots scored 2\.17 more in regulation, about the same as the 2\.15 in all games \(NHL, 2025-26 and this season, 242 games\)\.$/.test(k0), k0]);
  on('nhl', G4('nhl', 0, 1, 3, 8, 0), rows([0, 0], [0, 1], [0, 0]), hk, { tb: TB(24, 27) });
  const k1 = L('nhl', hk); on('nhl', G4('nhl', 0, 1, 3, 4, 0), rows([0, 0], [0, 1], [0, 0]), hk, { tb: TB(26, 30) }); const k2 = L('nhl', hk);
  T('R4 … each checkpoint its own figures: with 10:00 left 1.35 against 1.23 (289 games), with 5:00 left 0.92 against 0.81 (326)', () => [/with 10 minutes left \(the last point measured\), games 2\+ goals short of their shots scored 1\.35 more in regulation, against 1\.23 in all games .*289 games/.test(k1) && /with 5 minutes left \(the last point measured\), games 2\+ goals short of their shots scored 0\.92 more in regulation, against 0\.81 in all games .*326 games/.test(k2), [k1, k2]]);
  T('F8 the NHL\'s bands said as they went: short of the shots with 5 and 10 minutes left, such games scored MORE than all games — "if anything it turns", never as if the same (1.70.1 (n)\'s first build: "It doesn\'t carry — … 0.92 more …, against 0.81")', () => [/^Games like this: .*It doesn't carry — if anything it turns: with 10 minutes left/.test(k1) && /It doesn't carry — if anything it turns: with 5 minutes left/.test(k2), [k1, k2]]);
  on('nhl', G4('nhl', 0, 1, 3, 11, 0), rows([0, 0], [0, 1], [0, 0]), hk, { tb: TB(22, 24) }); const k4 = L('nhl', hk);
  T('F8 the checkpoint quoted is the last one passed, said so: at 11:00 left, "after two periods (the last point measured)" — its goals to come counted from there (1.70.1 (n)\'s first build: "after two periods" with no word of it)', () => [/It doesn't carry — after two periods \(the last point measured\), games 2\+ goals short of their shots scored 2\.17 more in regulation, about the same as the 2\.15 in all games/.test(k4), k4]);
  on('nhl', G4('nhl', 5, 4, 2, 0, 0, { periodName: '2nd' }), rows([3, 2], [2, 2], null), hk, { tb: TB(25, 26) });
  const k3 = L('nhl', hk);
  T('R4 … goals past the shots: 9 on 51 (5.4 at 10.5%) — 3.6 past, its own band', () => [/^Games like this: 9 goals on 51 shots on goal — 3\.6 past the league's 10\.5% of them\. It doesn't carry — after two periods, games 2\+ goals past their shots scored 2\.19 more in regulation, about the same as the 2\.15 in all games \(NHL, 2025-26 and this season, 263 games\)\.$/.test(k3), k3]);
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
