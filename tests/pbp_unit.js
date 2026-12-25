// The deeper play-by-play (1.19): what pbpSummary now keeps from Real's "All plays" feed, sport by sport, the tennis
// point-by-point summary, and the dictionary of Real's play tags. The plays below are made up, but shaped exactly like Real's
// (field names and values copied from real responses): type, label, detail, distance, points, tags, additionalInfo…
const { load, check, done } = require('./_script');
const store = {};
const S = load(['pbpSummary', 'pbpExtras', 'tennisSummary', 'tagNames', 'playReadings'], store);
const A = 11, H = 22;
const game = (sport, extra = {}) => ({ id: 1, sport, awayTeamId: A, homeTeamId: H, status: 'final', isClosed: true, ...extra });
let seq = 0;
const play = (teamId, type, o = {}) => ({ id: ++seq, sequence: seq, teamId, type, period: 1, timeRemainingMinutes: 5, timeRemainingSeconds: 0, points: 0, tags: [], ...o });

// ---------------- football: downs, third down by distance, fourth down, drives, red zone, big plays
{
  const ai = (down, togo, yte, drive, n, more = {}) => ({ down, distanceToGo: togo, yardsToEndzone: yte, driveSequence: drive, sequenceInDrive: n, possessionTeamId: more.poss ?? A, noPlay: false, ...more });
  const plays = [
    play(A, 'Rush', { distance: 4, label: '4-yd rush', additionalInfo: ai(1, 10, 75, 1, 1, { epa: 0.1 }) }),
    play(A, 'PassCompleted', { distance: 22, label: '22-yd catch', tags: [1061], additionalInfo: ai(2, 6, 71, 1, 2, { epa: 1.9, fieldLocation: 'right', yac: 9 }) }),
    play(A, 'PassIncomplete', { distance: 12, label: 'Incomplete 12-yd pass', additionalInfo: ai(1, 10, 49, 1, 3, { epa: -0.6, fieldLocation: 'left' }) }),
    play(A, 'Rush', { distance: 12, label: '12-yd rush', additionalInfo: ai(2, 10, 49, 1, 4, { epa: 0.9 }) }),
    play(A, 'Rush', { distance: 2, label: '2-yd rush', additionalInfo: ai(3, 3, 18, 1, 5, { epa: -0.4 }) }),          // third and short, stopped, in the red zone
    play(A, 'FieldGoal', { distance: 34, label: '34-yd FG', points: 3, tags: [1064, 1218], additionalInfo: ai(4, 1, 16, 1, 6) }),
    play(A, 'PassCompleted', { distance: 3, label: '3-yd catch', additionalInfo: ai(1, 10, 80, 3, 1, { epa: -0.2, fieldLocation: 'middle', yac: 1 }) }),
    play(A, 'PassIncomplete', { distance: 8, label: 'Incomplete 8-yd pass', additionalInfo: ai(2, 7, 77, 3, 2, { epa: -0.5, fieldLocation: 'right' }) }),
    play(A, 'Sack', { distance: 6, label: 'Sacked for -6', additionalInfo: ai(3, 7, 77, 3, 3, { epa: -1.4 }) }),          // third and medium, sacked
    play(A, 'Punt', { distance: 44, label: '44-yd punt', additionalInfo: ai(4, 13, 83, 3, 4) }),                           // three-and-out
    play(A, 'PassCompleted', { distance: 9, label: '9-yd catch', additionalInfo: ai(3, 9, 40, 5, 1, { epa: 1.2, fieldLocation: 'right', yac: 2 }) }), // third and long, converted
    play(A, 'Rush', { distance: 1, label: 'QB sneak for 1', additionalInfo: ai(4, 1, 31, 5, 2, { epa: 0.8 }) }),          // went for it on fourth down and made it
    play(A, 'Touchdown', { distance: 30, label: '30-yd TD catch', points: 7, tags: [1061, 1217], additionalInfo: ai(1, 10, 30, 5, 3, { epa: 4.1, fieldLocation: 'left', yac: 12 }) }),
    play(A, 'Rush', { distance: -1, label: 'Kneel', additionalInfo: ai(1, 10, 60, 7, 1, { kneel: true }) }),              // a kneel-down is not a play
    play(H, 'PassIntercepted', { distance: 15, label: 'Interception, 15-yd return', additionalInfo: ai(2, 8, 55, 9, 2, { epa: -3.1, poss: A }) }), // the defence's play: counted against A's offence
    play(H, 'Touchdown', { distance: 5, label: '5-yd TD run', points: 7, additionalInfo: ai(2, 5, 5, 2, 4, { epa: 1.7, poss: H }) }),
    play(H, 'Penalty', { distance: -5, label: '5-yd false start, accepted', additionalInfo: ai(1, 10, 70, 4, 1, { poss: H }) }),
  ];
  const v = S.pbpSummary({ game: game('nfl'), plays }, 'nfl'), X = v.x.a;
  check('nfl: first down — 4 plays (the kneel left out), 37 yards, 2 of them passes', X.dn[1][0] === 4 && X.dn[1][1] === 4 + 0 + 3 + 30 && X.dn[1][4] === 3, X.dn[1]);
  check('nfl: third down — 3 tries, 1 converted; split short 0/1, medium 0/1, long 1/1', X.dn[3][0] === 3 && X.dn[3][5] === 1 && X.t3.s.join() === '1,0' && X.t3.m.join() === '1,0' && X.t3.l.join() === '1,1', { dn3: X.dn[3], t3: X.t3 });
  check('nfl: the sack counts as a pass play and loses 6', X.dn[3][1] === 2 - 6 + 9, X.dn[3][1]);
  check('nfl: fourth down — went for it once and made it, punted once, kicked once (made)', X.d4.join() === '1,1,1,1,1', X.d4);
  check('nfl: drives — 4 with plays (the kneel-down drive left out), 10 points, 2 scored, 1 three-and-out, 1 touchdown drive', X.dr[0] === 4 && X.dr[2] === 10 && X.dr[3] === 2 && X.dr[4] === 1 && X.dr[5] === 1, X.dr);
  check('nfl: red zone — 1 drive got inside the 20 (it ended in a field goal); the 30-yard touchdown was not a red-zone drive', X.dr[6] === 1 && X.dr[7] === 0 && X.rzp.join() === '1,0,0', { dr: X.dr, rzp: X.rzp });
  check('nfl: drives start, on average, 65 yards from the end zone', X.dr[9] === 4 && X.dr[8] === 75 + 80 + 40 + 55, X.dr);
  check('nfl: big plays — 1 run of 10+ in 4 runs, 2 pass plays of 20+ in 8', X.ex[0] === 1 && X.ex[2] === 4 && X.ex[1] === 2 && X.ex[3] === 8, X.ex);
  check('nfl: EPA kept separately for passes and runs', X.ep[0] === 8 && X.ep[2] === 4 && Math.abs(X.ep[1] - (1.9 - 0.6 - 0.2 - 0.5 - 1.4 + 1.2 + 4.1 - 3.1)) < 0.01, X.ep);
  check('nfl: where the throws go — right 3 (2 caught, 31 yds), left 2 (1 caught, 30), middle 1', X.loc.right.join() === '3,2,31' && X.loc.left.join() === '2,1,30' && X.loc.middle.join() === '1,1,3', X.loc);
  check('nfl: yards after the catch — 4 catches, 24 of 64 yards', X.yac.join() === '4,24,64', X.yac);
  check('nfl: field goals 1/1; the home side\'s penalty is its own', X.fg.join() === '1,1,0,0' && v.x.h.pen[0] === 1 && !X.pen, { fg: X.fg, pen: v.x.h.pen });
  check('nfl: scoring plays carry their tags and distance', v.sc.length === 3 && v.sc[0][2] === 3 && v.sc[0][3].join() === '1064,1218' && v.sc[1][4] === 30, v.sc);
  check('nfl: tag 1061 was on 2 of the away side\'s plays, 1 of which scored', v.tg.a[1061].join() === '2,1', v.tg.a[1061]);
}

// ---------------- (1.26) football: each ball carrier's and target's touches by player (ply), kept for the offence's side
{
  const ai = (down, yte, more = {}) => ({ down, distanceToGo: 10, yardsToEndzone: yte, driveSequence: 1, possessionTeamId: more.poss ?? A, noPlay: false, ...more });
  const RB = 21, WR = 31, TE = 41, QB = 11, DB = 99;
  const plays = [
    play(A, 'Touchdown', { subType: 'Rush', distance: 8, points: 7, label: '8-yd TD', primaryPlayerId: RB, tertiaryPlayerId: 61, additionalInfo: ai(2, 8) }),                       // a run by Real's subType (no "run" in the label)
    play(A, 'PassCompleted', { distance: 9, label: '9-yd catch', primaryPlayerId: WR, secondaryPlayerId: QB, tertiaryPlayerId: 88, additionalInfo: ai(1, 15) }),                   // the receiver is the primary, the passer the secondary
    play(A, 'PassIncomplete', { distance: 5, label: 'Incomplete 5-yd pass', primaryPlayerId: TE, secondaryPlayerId: QB, additionalInfo: ai(2, 5) }),
    play(H, 'PassIntercepted', { distance: 0, label: 'Interception', primaryPlayerId: DB, secondaryPlayerId: QB, tertiaryPlayerId: WR, additionalInfo: ai(3, 12) }),             // the defence's play: the intended receiver is the tertiary
    play(A, 'Touchdown', { subType: 'PassCompleted', distance: 4, points: 7, label: '4-yd TD', primaryPlayerId: TE, secondaryPlayerId: QB, tertiaryPlayerId: 61, additionalInfo: ai(1, 4) }),
    play(A, 'Rush', { distance: -1, label: 'Kneel', primaryPlayerId: QB, additionalInfo: ai(1, 60, { kneel: true }) }),                                                         // a kneel-down: no carry
    play(A, 'PassCompleted', { distance: 18, label: '18-yd catch', primaryPlayerId: WR, secondaryPlayerId: QB, additionalInfo: ai(1, 18, { noPlay: true }) }),                    // wiped out by a penalty
    play(H, 'Touchdown', { subType: 'PassIntercepted', distance: 30, points: 6, label: '30-yd TD pick six', primaryPlayerId: DB, additionalInfo: ai(3, 30) }),                   // a pick six: the defence's touchdown
    play(A, 'TwoPointConversion', { subType: 'Rush', points: 2, label: '2-pt conversion succeeded', primaryPlayerId: RB, additionalInfo: { possessionTeamId: A } }),           // a try: no down, no touch
  ];
  const v = S.pbpSummary({ game: game('nfl'), plays }, 'nfl'), ply = v.x.a.ply;
  check('nfl ply: the runner — 1 carry for 8 inside the 10, a touchdown there (Real\'s subType "Rush" read before the label)', ply[RB].join() === '0,0,0,1,8,0,1,1,0,1,1,1', ply[RB]);
  check('nfl ply: the receiver — a catch for 9 from the 15 and the target of the interception from the 12 (2 targets inside the 20)', ply[WR].join() === '2,1,9,0,0,2,0,0,0,0,0,0', ply[WR]);
  check('nfl ply: the tight end — an incompletion from the 5 and a touchdown catch from the 4 (subType "PassCompleted")', ply[TE].join() === '2,1,4,0,0,2,0,1,2,0,1,1', ply[TE]);
  check('nfl ply: nothing for the passer (the kneel, the wiped-out catch), the defender, the pick six or the two-point try; the defence\'s side has none',
    Object.keys(ply).sort().join() === [RB, WR, TE].map(String).sort().join() && !v.x.h.ply, { a: Object.keys(ply), h: v.x.h.ply });
  check('nfl: the summary carries football\'s version (pv 2 since 1.84.45: every yard gained) — a summary saved under an older one is read once more', v.pv === 2, v.pv);
  check('nfl: the run touchdown by subType counts as a rush in the red zone and by down (2nd down: the run TD + the incompletion)', v.x.a.dn[2][0] === 2 && v.x.a.dn[2][4] === 1 && v.x.a.rzp[2] === 2, { dn2: v.x.a.dn[2], rzp: v.x.a.rzp });
}

// ---------------- hockey: shot types, distance, slot, zone faceoffs, penalties
{
  const plays = [
    play(A, 'ShotOnGoal', { detail: 'wrist', distance: 44, label: "44' wrister shot on goal", additionalInfo: { x: -50, y: 30 } }),
    play(A, 'ShotOnGoal', { detail: null, distance: 31, label: "31' deepshot power-play slapshot shot on goal", additionalInfo: { x: -60, y: -30 } }),
    play(A, 'Goal', { detail: 'tip-in', distance: 9, points: 1, label: "9' tip-in goal", tags: [3110], additionalInfo: { x: -80, y: 4 } }),
    play(A, 'ShotOnGoal', { detail: 'wrist', distance: 162, label: "162' center-icer wrister shot on goal", additionalInfo: { x: 70, y: 0 } }), // a dump-in from the far end: no distance bucket
    play(A, 'Goal', { detail: 'snap', distance: 22, points: 1, label: "22' snapshot goal", additionalInfo: { x: -78, y: -19 } }),
    play(A, 'Faceoff', { label: 'Offensive zone faceoff', additionalInfo: { zone: 'offensive' } }),
    play(A, 'Faceoff', { label: 'Offensive zone faceoff', additionalInfo: { zone: 'offensive' } }),
    play(A, 'Faceoff', { label: 'Defensive zone faceoff', additionalInfo: { zone: 'defensive' } }),
    play(A, 'Penalty', { detail: 'Tripping', label: 'Tripping', additionalInfo: { penaltyMinutes: 2 } }),
    play(A, 'Penalty', { detail: 'Fighting', label: 'Fighting', additionalInfo: { penaltyMinutes: 5 } }),
    play(A, 'Giveaway', { label: 'Defensive zone giveaway' }), play(A, 'Giveaway', { label: 'Offensive zone giveaway' }), play(A, 'Hit', { label: 'Neutral zone hit' }),
  ];
  const X = S.pbpSummary({ game: game('nhl'), plays }, 'nhl').x.a;
  check('nhl: shots by type — wrist 2, slap 1 (read from the label), tip-in 1 with a goal, snap 1 with a goal', X.sh.wrist.join() === '2,0' && X.sh.slap.join() === '1,0' && X.sh['tip-in'].join() === '1,1' && X.sh.snap.join() === '1,1', X.sh);
  check('nhl: distance — 4 shots counted (the 162-footer left out), 1 from 20 ft or closer (a goal), 1 from 40+', X.ds[0] === 4 && X.ds[1] === 44 + 31 + 9 + 22 && X.ds[2] === 1 && X.ds[3] === 1 && X.ds[4] === 1, X.ds);
  check('nhl: from the slot — 2 shots, both goals', X.ds[6] === 2 && X.ds[7] === 2, X.ds);
  check('nhl: faceoff wins by zone, penalties by kind, 7 penalty minutes', X.fz.offensive === 2 && X.fz.defensive === 1 && X.pn.Tripping === 1 && X.pn.Fighting === 1 && X.pim === 7, { fz: X.fz, pn: X.pn, pim: X.pim });
  check('nhl: giveaways and hits by zone (offensive, neutral, own)', X.zn.Giveaway.join() === '1,0,1' && X.zn.Hit.join() === '0,1,0', X.zn);
}

// ---------------- baseball: left / right splits, pitch mix, contact, runners in scoring position
{
  const pitch = (type, speed, label, call) => ({ type, speed, label, call });
  const pa = (team, batter, pitcher, type, batSide, pitchHand, o = {}) => play(team, type, { primaryPlayerId: batter, secondaryPlayerId: pitcher, period: o.inn || 1, points: o.pts || 0, tags: o.tags || [],
    additionalInfo: { batSide, pitchHand, isHit: /Single|Double|Triple|HomeRun/.test(type) ? true : undefined, hitData: o.ev ? { exitVelocity: o.ev, xba: o.xba || '.300', trajectory: o.traj || 'ground_ball' } : undefined, runners: o.risp ? [{ startBase: '2B', endBase: '3B' }] : [], pitches: o.pitches || [] } });
  const plays = [
    pa(A, 101, 900, 'Single', 'L', 'R', { ev: 101.2, xba: '.640', traj: 'line_drive', pitches: [pitch('4S Fastball', 96, 'Called strike', 'C'), pitch('Slider', 86, 'In play, no out', 'D')] }),
    pa(A, 102, 900, 'Strikeout', 'R', 'R', { pitches: [pitch('4S Fastball', 97, 'Swinging strike', 'S'), pitch('Slider', 87, 'Ball', 'B'), pitch('Slider', 85, 'Swinging strike', 'S'), pitch('4S Fastball', 98, 'Swinging strike', 'S')] }),
    pa(A, 103, 900, 'Walk', 'L', 'R', { pitches: [pitch('4S Fastball', 95, 'Ball', 'B'), pitch('Changeup', 84, 'Ball', 'B'), pitch('4S Fastball', 96, 'Ball', '*B'), pitch('4S Fastball', 96, 'Ball', 'B')] }),
    pa(A, 101, 900, 'HomeRun', 'L', 'R', { ev: 108, xba: '.950', traj: 'fly_ball', pts: 2, risp: true, tags: [6164], pitches: [pitch('Changeup', 85, 'In play, run(s)', 'E')] }),
    pa(A, 102, 901, 'FieldOut', 'R', 'L', { ev: 88, xba: '.120', traj: 'ground_ball', risp: true, pitches: [pitch('Sinker', 93, 'In play, out(s)', 'X')] }),
    pa(A, 104, 901, 'SacrificeFly', 'R', 'L', { ev: 91, xba: '.200', traj: 'fly_ball', pts: 1, pitches: [pitch('Sinker', 92, 'In play, run(s)', 'E')] }),
    play(A, 'StolenBase', { primaryPlayerId: 101, additionalInfo: { batSide: 'L', pitchHand: 'R' } }), // not a plate appearance
    pa(H, 201, 950, 'Double', 'R', 'L', { ev: 99, xba: '.700', traj: 'line_drive', pitches: [pitch('Curveball', 79, 'In play, no out', 'D')] }),
  ];
  const v = S.pbpSummary({ game: game('mlb'), plays }, 'mlb'), X = v.x.a;
  check('mlb: against right-handed pitching — 4 PA, 3 AB (the walk is no at-bat), 2 hits, 5 total bases, 1 HR, 1 K, 1 BB', X.vh.R.join() === '4,3,2,5,1,1,1', X.vh.R);
  check('mlb: against left-handed pitching — 2 PA, 1 AB (the sacrifice fly is no at-bat), no hit', X.vh.L.join() === '2,1,0,0,0,0,0', X.vh.L);
  check('mlb: by the batter\'s own side — left-handed batters 3 PA with both hits', X.bs.L.join() === '3,2,2,5,1,0,1' && X.bs.R[0] === 3, X.bs);
  check('mlb: contact — 4 balls in play, 2 hit 95+, 1 grounder / 1 liner / 2 flies', X.ct[0] === 4 && X.ct[2] === 2 && X.ct[4] === 1 && X.ct[5] === 1 && X.ct[6] === 2, X.ct);
  check('mlb: with a runner on second or third — 2 PA, 2 AB, 1 hit', X.risp.join() === '2,2,1', X.risp);
  const P = v.pit[900];
  check('mlb: pitcher 900 pitches for the home side, right-handed, faced 4', P.s === 'h' && P.h === 'R' && P.pa === 4 && P.k === 1 && P.bb === 1 && P.hr === 1, { s: P.s, h: P.h, pa: P.pa });
  check('mlb: his 11 pitches — 3 swings and misses, 1 called strike, first-pitch strike to 3 of 4', P.n === 11 && P.sw === 3 && P.cs === 1 && P.fps.join() === '4,3', { n: P.n, sw: P.sw, cs: P.cs, fps: P.fps });
  check('mlb: his pitch mix with speeds — fastball 6 (avg 96.3), slider 3, changeup 2', P.mix['4S Fastball'][0] === 6 && Math.abs(P.mix['4S Fastball'][1] / P.mix['4S Fastball'][2] - 96.33) < 0.05 && P.mix.Slider[0] === 3 && P.mix.Changeup[0] === 2 && P.mix['4S Fastball'][3] === 2, P.mix);
  check('mlb: against left-handed batters he gave up 2 hits in 3; right-handed: a strikeout', P.vs.L.join() === '3,2,0,1' && P.vs.R.join() === '1,0,1,0', P.vs);
  check('mlb: batter 101 against right-handers — 2-for-2 with a home run', v.bat[101].R.join() === '2,2,2,5,1,0,0' && v.bat[101].s === 'a', v.bat[101]);
  check('mlb: the stolen base is not a plate appearance; scoring plays are kept by inning', X.vh.R[0] + X.vh.L[0] === 6 && v.sc.length === 2 && v.sc[0][0] === 1, v.sc);
}

// ---------------- soccer: every shot's xG, where from, build-up, quarter-hours, cards, changes
{
  const shot = (team, type, min, o = {}) => play(team, type, { timeRemainingMinutes: min, period: min < 45 ? 1 : 2, distance: o.dist ?? 20, label: o.label || 'shot', points: type === 'Goal' ? 1 : 0, tags: o.tags || [],
    additionalInfo: { x: 85, y: 50, numPasses: o.passes, expectedValues: o.xg == null ? [] : [{ value: String(o.xg), statType: 23 }, { value: '0.0', statType: 26 }] } });
  const plays = [
    shot(A, 'ShotOffTarget', 7, { xg: 0.04, dist: 26, passes: 1 }), shot(A, 'ShotOnGoal', 22, { xg: 0.12, dist: 15, passes: 5, label: '15-yd header saved' }),
    shot(A, 'Goal', 33, { xg: 0.41, dist: 8, passes: 2, tags: [9010, 8890] }), shot(A, 'Goal', 71, { xg: 0.09, dist: 24, passes: 12 }), shot(A, 'ShotOnGoal', 88, { xg: 0.33, dist: 11, passes: 9 }),
    shot(H, 'ShotOffTarget', 95, { xg: 0.05, dist: 30 }),                                   // stoppage time lands in the last quarter-hour
    play(A, 'Card', { timeRemainingMinutes: 38, label: 'Yellow card' }), play(A, 'Card', { timeRemainingMinutes: 80, period: 2, label: 'Red card' }),
    play(A, 'Substitution', { timeRemainingMinutes: 58, period: 2, label: 'Substitution' }), play(A, 'Substitution', { timeRemainingMinutes: 77, period: 2, label: 'Substitution' }),
    play(A, 'Possession', { timeRemainingMinutes: 50, period: 2, label: '20-pass possession' }), play(H, 'VAR', { timeRemainingMinutes: 60, period: 2, label: 'VAR check' }),
  ];
  const v = S.pbpSummary({ game: game('soccer'), plays }, 'soccer'), X = v.x.a;
  check('soccer: 5 shots, 4 on target, 2 goals, xG 0.99 with 2 big chances (best 0.41)', X.sh[0] === 5 && X.sh[1] === 4 && X.sh[2] === 2 && Math.abs(X.sh[4] - 0.99) < 0.001 && X.sh[5] === 2 && X.sh[8] === 0.41, X.sh);
  check('soccer: 3 from 18 yards or closer, 1 header', X.sh[6] === 3 && X.sh[7] === 1, X.sh);
  check('soccer: shots by quarter-hour 1 / 1 / 1 / 0 / 1 / 1, with the xG of each', X.q.join() === '1,1,1,0,1,1' && X.qx[2] === 0.41 && X.qx[5] === 0.33, { q: X.q, qx: X.qx });
  check('soccer: build-up — 2 shots after 0–2 passes (1 goal), 1 after 3–7, 2 after 8+ (1 goal)', X.bu.join() === '2,1,1,0,2,1', X.bu);
  check('soccer: cards by minute (the red marked), change minutes, a long possession; the VAR check is the home side\'s', JSON.stringify(X.cd) === '[[38,"Y"],[80,"R"]]' && X.sb.join() === '58,77' && X.lp === 1 && v.x.h.var === 1, { cd: X.cd, sb: X.sb });
  check('soccer: the home shot in the 95th minute counts in the last quarter-hour', v.x.h.q[5] === 1 && v.x.h.sh[0] === 1, v.x.h.q);
  check('soccer: goals are kept as scoring plays with minute, tags and distance', v.sc.length === 2 && v.sc[0][0] === 33 && v.sc[0][3].join() === '9010,8890' && v.sc[0][4] === 8, v.sc);
}

// ---------------- basketball: clutch time, assisted baskets, shot range
{
  const fg = (team, made, per, min, dist, pts, hs, as, o = {}) => play(team, made ? 'FieldGoalMade' : 'FieldGoalMissed', { period: per, timeRemainingMinutes: min, distance: dist, points: made ? pts : 0, homeTeamScore: hs, awayTeamScore: as, primaryPlayerId: o.by || 7, secondaryPlayerId: o.pass || null });
  const plays = [
    fg(A, true, 1, 9, 2, 2, 0, 2, { pass: 8 }), fg(A, false, 2, 4, 15, 0, 20, 22), fg(A, true, 3, 6, 24, 3, 50, 55), fg(A, false, 3, 2, 26, 0, 60, 58),
    fg(A, true, 4, 4, 3, 2, 96, 97, { by: 7, pass: 9 }),    // clutch: 95-96 before it... (within 5)
    fg(A, false, 4, 2, 25, 0, 99, 97, { by: 7 }),           // clutch three, missed
    play(A, 'FreeThrows', { period: 4, timeRemainingMinutes: 1, points: 2, homeTeamScore: 99, awayTeamScore: 99, primaryPlayerId: 7 }),
    play(A, 'Turnover', { period: 4, timeRemainingMinutes: 0, timeRemainingSeconds: 30, homeTeamScore: 101, awayTeamScore: 99 }),
    fg(H, true, 4, 3, 1, 2, 99, 97, { by: 30 }),
    fg(A, true, 4, 6, 5, 2, 90, 92),                         // more than five minutes left: not clutch
    fg(H, true, 4, 4, 23, 3, 120, 90, { by: 30 }),           // a 30-point game: not clutch
  ];
  const v = S.pbpSummary({ game: game('nba'), plays }, 'nba'), X = v.x.a;
  check('nba: clutch time — 2 shots, 1 made, 1 three tried, 1 trip to the line, 4 points, 1 turnover', X.cl[0] === 2 && X.cl[1] === 1 && X.cl[2] === 1 && X.cl[3] === 0 && X.cl[4] === 1 && X.cl[5] === 4 && X.cl[6] === 1, X.cl);
  check('nba: who took the clutch shots — player 7: 1 of 2, 4 points; the home scorer 1 of 1', v.clp[7].join() === '2,1,4' && v.clp[30].join() === '1,1,2', v.clp);
  check('nba: 4 baskets, 2 off a pass', X.as.join() === '4,2', X.as);
  check('nba: shot range — rim 2 (2 made), mid-range 2 (1; a 5-footer is mid-range), threes 3 (1)', X.rg.join() === '2,2,2,1,3,1', X.rg);
  check('nba: the home side\'s late basket in a tight game is clutch; its three in a blowout is not', v.x.h.cl[0] === 1 && v.x.h.cl[1] === 1, v.x.h.cl);
  check('nba: the older summary is untouched (FG made / attempted by quarter)', v.S.a.fgm.reduce((x, y) => x + y, 0) === 4 && v.S.a.fga.reduce((x, y) => x + y, 0) === 7, { fgm: v.S.a.fgm, fga: v.S.a.fga });
}

// ---------------- tennis: serve and return, point by point
{
  const pt = (server, winner, a, h, o = {}) => ({ server, winner, awayScore: a, homeScore: h, isAce: !!o.ace, isDoubleFault: !!o.df, firstServeFault: !!o.fault, serveNumber: o.fault ? 2 : 1, result: server === winner ? 'server_won' : 'receiver_won' });
  const gm = (server, isBreak, points, o = {}) => ({ id: ++seq, type: 'Game', additionalInfo: { server, isBreak, points, isTiebreak: !!o.tb, aceCount: points.filter(p => p.isAce).length, doubleFaultCount: points.filter(p => p.isDoubleFault).length } });
  const plays = [
    // away holds to love with two aces
    gm('away', false, [pt('away', 'away', 1, 0, { ace: true }), pt('away', 'away', 2, 0), pt('away', 'away', 3, 0, { fault: true }), pt('away', 'away', 4, 0, { ace: true })]),
    // home is broken: 0-40 (three break points), saves one, loses the next; one double fault
    gm('home', true, [pt('home', 'away', 1, 0), pt('home', 'away', 2, 0, { df: true, fault: true }), pt('home', 'away', 3, 0), pt('home', 'home', 3, 1), pt('home', 'away', 4, 1, { fault: true })]),
    // a tiebreak game: each point has its own server, and it is not a service game for anyone
    gm('away', false, [pt('away', 'away', 1, 0), pt('home', 'home', 1, 1), pt('home', 'away', 2, 1)], { tb: true }),
    { id: ++seq, type: 'Set', additionalInfo: { setNumber: 1, setGamesAway: 7, setGamesHome: 6, isTiebreak: true, durationDisplay: '58m' } },
    { id: ++seq, type: 'Set', additionalInfo: { setNumber: 2, setGamesAway: 6, setGamesHome: 3, isTiebreak: false, durationDisplay: '34m' } },
  ];
  const t = S.tennisSummary({ game: game('tennis'), plays }), a = t.S.away, h = t.S.home;
  check('tennis: away served 1 game and held it; home served 1 and was broken', a.sg === 1 && a.held === 1 && h.sg === 1 && h.held === 0, { a: [a.sg, a.held], h: [h.sg, h.held] });
  check('tennis: away — 5 service points, all won, 2 aces, first serve in on 4', a.sp === 5 && a.spw === 5 && a.ace === 2 && a.f1 === 4 && a.s2 === 1, a);
  check('tennis: home — 7 service points, 2 won, 1 double fault, 2 second serves both lost', h.sp === 7 && h.spw === 2 && h.df === 1 && h.s2 === 2 && h.s2w === 0, h);
  check('tennis: home faced 2 break points and saved 1', h.bpf === 2 && h.bps === 1, { bpf: h.bpf, bps: h.bps });
  check('tennis: away faced none', a.bpf === 0, a.bpf);
  check('tennis: sets kept in order with the tiebreak marked', JSON.stringify(t.sets) === '[[1,7,6,1,"58m"],[2,6,3,0,"34m"]]' && t.games === 3, t.sets);
  check('tennis: a feed with no games gives nothing (never a crash)', S.tennisSummary({ game: game('tennis'), plays: [{ id: 1, type: 'Set', additionalInfo: {} }] }) === null && S.tennisSummary(null) === null);
}

// ---------------- Real's tag names: asked for once each, GET only, kept for good
(async () => {
  const asked = [];
  const realGet = async path => { asked.push(path); const id = +/\/tags\/(\d+)\//.exec(path)[1]; if (id === 404) throw new Error('not found'); return { tag: { id, label: `Label ${id}`, hashTag: `Tag${id}` }, count: id * 10 }; };
  const pbp = { g1: { sc: [[10, 'a', 1, [5, 6], 12]], tg: { a: { 5: [3, 1], 7: [9, 0], 404: [1, 0] }, h: { 8: [2, 0] } } }, g2: null };
  const d1 = await S.tagNames('soccer', pbp, realGet, () => {}, [77]);
  check('tags: one GET per unknown tag, on Real\'s tag-info path', asked.length === 6 && asked.every(p => /^\/tags\/\d+\/sport\/soccer\/info$/.test(p)), asked);
  check('tags: the ones on scoring plays are asked for first', asked.slice(0, 2).sort().join() === '/tags/5/sport/soccer/info,/tags/6/sport/soccer/info', asked.slice(0, 2));
  check('tags: names kept as [hashtag, label, how often Real has used it]', JSON.stringify(d1[5]) === '["tag5","Label 5",50]' && d1[77][1] === 'Label 77' && !d1[404], d1[5]);
  check('tags: saved under tags:soccer', !!store['tags:soccer'] && JSON.parse(store['tags:soccer'])[7][0] === 'tag7');
  const before = asked.length;
  const d2 = await S.tagNames('soccer', pbp, realGet, () => {}, [77]);
  check('tags: the second time only the one that failed is asked for again', asked.length === before + 1 && asked[before] === '/tags/404/sport/soccer/info' && d2[8][0] === 'tag8', asked.slice(before));
  const many = { g: { sc: [], tg: { a: Object.fromEntries(Array.from({ length: 300 }, (_, i) => [1000 + i, [300 - i, 0]])), h: {} } } };
  const n0 = asked.length; await S.tagNames('nba', many, realGet);
  check('tags: never more than 90 new names in one reading — the most common first', asked.length - n0 === 90 && asked[n0] === '/tags/1000/sport/nba/info', asked.length - n0);
  done();
})();
