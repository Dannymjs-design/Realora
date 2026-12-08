// 1.60.1 — the user's report (FEY @ VIK, projected 4.4 goals): "A combo leg's numbers disagreed with the tracker — Total Goals: Over 0.5 —
// simulated 97.4%, the tracker 88.0%". The tracker holds a soccer line that still needs a goal at GOAL_CAP (88%) — a cap, not its price —
// and the combos' guard compared the simulation with the cap: a sure-looking leg was set aside and the 🔧 log said so. Each check fails on
// 1.60.0. The fixtures are made up.   Run: node tests/v1601_unit.js   (V1601_FILE = an older copy runs it on one)
'use strict';
const { load } = require('./_script');
const path = require('path');
const FILE = process.env.V1601_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, info) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok ? '' : ` → ${typeof info === 'string' ? info : JSON.stringify(info)}`}`); };
const tp = (market, pick, team, c) => ({ market, pick, team, counts: 'score', confidence: c, reason: 'r', against: 'a' });
const build = (ppts, extra, support0) => {
  const S = load(['sgpBuild', 'supportOf', 'tagBets', 'fracLeftRaw', 'goalCurve', 'cur', 'settings', 'trackPick'], { settings: { minConf: 60, learn: true, totalsHigh: false } }, { file: FILE });
  const fx = require('./_sgp_fx')(S, 60), f = fx.FX.soccer(), h1 = S.goalCurve(0.5);
  f.ppts = ppts; f.parts = [{ period: 'H1', away: +(ppts.away * h1).toFixed(3), home: +(ppts.home * h1).toFixed(3) }, { period: 'H2', away: +(ppts.away * (1 - h1)).toFixed(3), home: +(ppts.home * (1 - h1)).toFixed(3) }];
  f.team_picks = [...f.team_picks, extra];
  const m = fx.moment(f); S.tagBets(m.pred, m.rec.names, 'soccer');
  const support = support0 ? support0(S, m) : (t, isProp, alt) => S.supportOf(t, isProp, alt, m.rec, m.game, null);
  const ref = `T${m.pred.team_picks.length}`, t = m.pred.team_picks.at(-1);
  const out = S.sgpBuild(m.pred, null, { sport: 'soccer', names: m.rec.names, T: 60, recNow: m.rec, gameNow: m.game, data: { label: m.rec.label }, support, liveG: false, label: m.rec.label, at: 1, box: null });
  return { S, m, out, ref, t, cap: support(t, false, false), st: S.trackPick(t, false, m.rec, m.game, null) };
};

(() => {
  // the report's game: 1.92 – 2.52 projected (4.4 goals), Over 0.5 said 88% (the cap)
  const A = build({ away: 1.92, home: 2.52 }, tp('Total Goals', 'Over 0.5', 'game', 88));
    check('the tracker holds Over 0.5 at the goal cap (88%) — a cap: the line is marked capped', Math.round(A.cap) === 88 && A.st && A.st.capped === true, [A.cap, A.st && A.st.capped]);
  check('the combos take it as a leg: the guard reads the number under the cap, and the simulation agrees with it', A.out.ok.includes(A.ref) && A.out.drop.guard === 0, { ok: A.out.ok, drop: A.out.drop });
  check('…its confidence on the leg stays what the reading said (88)', A.out.leg[A.ref] && A.out.leg[A.ref].c === 88, A.out.leg[A.ref]);

  // a line far from the cap is untouched: the guard still sets a leg aside where the two really disagree
  // a soccer line far from the cap is as before (passes on 1.60.0 too: nothing changed for it)
  const B0 = build({ away: 1.4, home: 1.1 }, tp('TOT Total Goals', 'Under 2.5', 'TOT', 72));
  check('a soccer line far from the cap (TOT Under 2.5) is a leg, as before', B0.out.ok.includes(B0.ref) && B0.out.drop.guard === 0, { ok: B0.out.ok, drop: B0.out.drop });
  // in play: 0-0 with a little gone, Over 0.5 still capped — a leg too
  { const S = load(['sgpBuild', 'supportOf', 'tagBets', 'fracLeftRaw', 'goalCurve', 'cur', 'settings', 'trackPick'], { settings: { minConf: 60, learn: true, totalsHigh: false } }, { file: FILE });
    const fx = require('./_sgp_fx')(S, 60), f = fx.FX.soccer(), h1 = S.goalCurve(0.5), pp = { away: 1.92, home: 2.52 };
    f.ppts = pp; f.parts = [{ period: 'H1', away: +(pp.away * h1).toFixed(3), home: +(pp.home * h1).toFixed(3) }, { period: 'H2', away: +(pp.away * (1 - h1)).toFixed(3), home: +(pp.home * (1 - h1)).toFixed(3) }];
    f.team_picks = [...f.team_picks, tp('Total Goals', 'Over 0.5', 'game', 88)];
    const m = fx.moment(f, 0.97); fx.lend(S, m); S.tagBets(m.pred, m.rec.names, 'soccer');
    const t = m.pred.team_picks.at(-1), ref = `T${m.pred.team_picks.length}`, st = S.trackPick(t, false, m.rec, m.game, m.box);
    const support = (x, isProp, alt) => S.supportOf(x, isProp, alt, m.rec, m.game, m.box);
    const out = S.sgpBuild(m.pred, null, { sport: 'soccer', names: m.rec.names, T: 60, recNow: m.rec, gameNow: m.game, data: { label: m.rec.label }, support, liveG: true, label: m.rec.label, at: 1, box: m.box });
    check('in play (0-0, a little gone): Over 0.5 still capped, and a leg', m.game.awayTeamScore + m.game.homeTeamScore === 0 && st && st.capped === true && out.ok.includes(ref), { score: [m.game.awayTeamScore, m.game.homeTeamScore], capped: st && st.capped, ok: out.ok, drop: out.drop }); }
  console.log(`${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0);
})();
