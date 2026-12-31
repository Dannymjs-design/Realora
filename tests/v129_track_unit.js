// 1.29 — the tracker in the states it priced plainly wrong (unit "track"): the NHL level in overtime (puck lines settled, team totals as
// "goes to N if it wins", the shoot-out's words, the Projections tab's Final), hockey's pulled goalie, baseball's extra innings and a game
// level from the 9th on, the soccer Projections tab's part being played — and a before / after grid: every other state priced exactly as
// 1.28's script priced it (p, words, numbers, scoreDecided, the Projections tab), compared with that script itself when git has it.
//   node tests/v129_track_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
const path = require('path');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
const { load, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git'); // (1.70.0: a commit this checkout lacks fails in a shallow clone — tests/_git.js)
const { n135 } = require('./_n135'); // (1.35's colours left out — see tests/_n135.js)
const { clk169 } = require('./_n169'); // (1.69.0 (h1): 1.28's clocks in Real's form — see tests/_n169.js)

const NAMES = ['trackPick', 'liveBase', 'fracLeftRaw', 'scoreDecided', 'pickState', 'projLive', 'cur', 'bandOf', 'bandTxt', 'xiLeft', 'xiPlayOn', 'xiRuns', 'extBase',
  'PULL_SECS', 'PULL_SHARE', 'PULL_RAMP', 'EN_RATE', 'X_RATE', 'XI_RUNS_MLB', 'endState', 'liveNumsHtml', 'woHalf', 'sideDist', 'xiGame', 'xiView', 'fmtSigned'];
// (1.63.13: soccer's rest learns from what the game shows after the reading — gameOpen, checked in v16313_unit.js; this comparison with an older version is made with it switched off, so it still shows nothing ELSE changed)
const SRC_NO_OPEN = (() => { const s0 = require('fs').readFileSync(process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8'), /* (1.70.3 (A): RP_FILE runs it against another copy) */ k = 'function gameOpen(expSince, goals, xgSince) {'; if (!s0.includes(k)) throw new Error('gameOpen not found'); return require('./_xs').noOtRamp(require('./_xs').noMarK(s0)) /* (the review's fix round, B-3 and B-7, off: tests/v1790m2_unit.js 7d, 7h) */.replace(k, `${k} return 1;`); })(); // (1.79.0 XS: the whole game's margin at its measured spread in play off — tests/v1790xs_unit.js checks it; everything else is held here as before)
const S = load(NAMES, {}, { src: require('./_fbc').noFb(require('./_soc').noSoc(SRC_NO_OPEN)) } /* (soccer's and football's own clocks taken out as well — tests/_soc.js, _fbc.js) */);
let OLD = null, why = '';
try { // the script this unit started from (1.28 + wave 1) — the grid's "before"
  const src = gitShow('a932a06'); if (src == null) throw new Error('git show a932a06 could not be read');
  OLD = load(NAMES.filter(n => ['trackPick', 'liveBase', 'fracLeftRaw', 'scoreDecided', 'pickState', 'projLive', 'cur', 'endState'].includes(n)), {}, { src });
} catch (e) { why = String(e.message || e).split('\n')[0]; }
// (1.70.3 (A), its review, finding 7: basketball's "End 4th" level and overtime states — priced anew — are compared with 1.70.2 as merged
//  in everything the change doesn't mean to move: all but the price, the note's words, and the overtime's measured points and spread)
let V2 = null;
try { const s2 = gitShow('5d23c56'), k = 'function gameOpen(expSince, goals, xgSince) {'; if (s2) V2 = load(['trackPick', 'liveBase', 'scoreDecided', 'projLive', 'cur', 'endState'], {}, { src: s2.includes(k) ? s2.replace(k, `${k} return 1;`) : s2 }); } catch { V2 = null; }

const TEAMS = {
  nhl: [{ id: 1, key: 'BOS', name: 'Bruins' }, { id: 2, key: 'TOR', name: 'Maple Leafs' }],
  nba: [{ id: 1, key: 'IND', name: 'Pacers' }, { id: 2, key: 'CLE', name: 'Cavaliers' }],
  nfl: [{ id: 1, key: 'KC', name: 'Chiefs' }, { id: 2, key: 'BUF', name: 'Bills' }],
  mlb: [{ id: 1, key: 'NYY', name: 'Yankees' }, { id: 2, key: 'BOS', name: 'Red Sox' }],
  ncaabb: [{ id: 1, key: 'LSU', name: 'Tigers' }, { id: 2, key: 'UF', name: 'Gators' }],
  soccer: [{ id: 1, key: 'FUL', name: 'Fulham' }, { id: 2, key: 'TOT', name: 'Tottenham' }],
};
const G = (sport, a, h, period, periodName, min, sec, more = {}) => ({ id: 77, sport, status: 'inprogress', isClosed: false, period, periodName, timeRemainingMinutes: min, timeRemainingSeconds: sec,
  awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: TEAMS[sport][0], homeTeam: TEAMS[sport][1], season: 2026, seasonType: 'regular', ...more });
const REC = (sport, pp, parts, live = null, fracRaw = 1) => {
  const [A, H] = TEAMS[sport];
  return { sport, at: Date.now() - 3600e3, label: `${A.key} @ ${H.key}`, names: { a: [A.key, A.name], h: [H.key, H.name] }, ...(live ? { live } : {}), frac: fracRaw, fracRaw,
    pred: { projected_points: pp, period_points: parts, winner: { team: H.key, win_probability: 57 }, team_picks: [], player_props: [] } };
};
const rows = list => list.map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
const tp = (market, pick, team, counts = 'score') => ({ market, pick, team, counts, confidence: 60, reason: 'r' });
const set = (X, game, per) => { X.cur.game = game; X.cur.livePeriods = rows(per || []); X.cur.liveBox = []; X.cur.liveTeamBox = []; X.cur.boxAt = Date.now(); X.cur.key = 'k'; X.cur.finalBox = null; };
const pct = r => (r ? Math.round(r.p * 1000) / 10 : null);
const near = (u, v, e = 1e-9) => Math.abs(u - v) <= e;

// ─────────────────────────────── 1. NHL level in overtime ───────────────────────────────
const nhlRec = REC('nhl', { away: 2.6, home: 3.4 }, [{ period: 'P1', away: 1, home: 1 }, { period: 'P2', away: 0.8, home: 1.0 }, { period: 'P3', away: 0.8, home: 1.4 }],
  { away: 1, home: 1, period: '2nd', pnum: 2, clock: '8:00' }, +S.fracLeftRaw(G('nhl', 1, 1, 2, '2nd', 8, 0), 'nhl').toFixed(4));
const per3 = [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 1, 1]];
const nhlStates = {
  'End 3rd': [G('nhl', 3, 3, 3, 'End 3rd', 0, 0), per3, 'level — overtime next'],
  'OT 3:30': [G('nhl', 3, 3, 4, 'OT', 3, 30), [...per3, ['OT', 0, 0]], 'level in overtime'],
  'End OT': [G('nhl', 3, 3, 4, 'End OT', 0, 0), [...per3, ['OT', 0, 0]], 'level — a shoot-out decides it'],
  'SO': [G('nhl', 3, 3, 5, 'SO', null, null), [...per3, ['OT', 0, 0], ['SO', 0, 0]], 'level — a shoot-out decides it'],
};
for (const [nm, [g, per, lvl]] of Object.entries(nhlStates)) {
  set(S, g, per);
  const T = (t, isProp = false) => S.trackPick(t, isProp, nhlRec, g, []);
  const ml = T(tp('Moneyline', 'TOR', 'TOR')), mlB = T(tp('Moneyline', 'BOS', 'BOS'));
  check(`NHL ${nm}: the moneyline is the plain win price, the two sides adding to 1`, ml && !ml.done && near(ml.p + mlB.p, 1, 1e-6), [pct(ml), pct(mlB)]);
  if (OLD) { set(OLD, g, per); const o = OLD.trackPick(tp('Moneyline', 'TOR', 'TOR'), false, nhlRec, g, []); check(`NHL ${nm}: … and exactly the price 1.28 gave it`, o && near(o.p, ml.p, 1e-12), [pct(o), pct(ml)]); }
  for (const [pick, team, want] of [['TOR -1.5', 'TOR', 'lost'], ['TOR +1.5', 'TOR', 'won'], ['BOS +1.5', 'BOS', 'won'], ['BOS -2.5', 'BOS', 'lost'], ['TOR +2.5', 'TOR', 'won']]) {
    const r = T(tp('Puck Line', pick, team)), sd = S.scoreDecided(tp('Puck Line', pick, team), pick, g, nhlRec.names, 'nhl');
    check(`NHL ${nm}: Puck Line ${pick} → ${want} at once ("one goal decides it, by 1"), scoreDecided the same`, r && r.done === want && /one goal decides it, by 1/.test(r.txt) && r.txt.startsWith(lvl) && sd === want, [r && r.done, r && r.txt, sd]);
  }
  const h05 = T(tp('Puck Line', 'TOR -0.5', 'TOR'));
  check(`NHL ${nm}: a −0.5 is the moneyline's own price`, h05 && !h05.done && near(h05.p, ml.p, 1e-12), [pct(h05), pct(ml)]);
  const reg = T(tp('Puck Line (Regulation)', 'TOR -1.5', 'TOR')), three = T(tp('Regulation Result (3-way)', 'Draw', 'game'));
  check(`NHL ${nm}: regulation's own lines settle on regulation (never "one goal decides it")`, reg && !/one goal decides/.test(reg.txt) && three && three.done === 'won', [reg && reg.txt, three && three.done]);
  check(`NHL ${nm}: scoreDecided leaves regulation's puck line and the moneyline alone`, S.scoreDecided(tp('Puck Line (Regulation)', 'TOR -1.5', 'TOR'), 'TOR -1.5', g, nhlRec.names, 'nhl') == null && S.scoreDecided(tp('Moneyline', 'TOR', 'TOR'), 'TOR', g, nhlRec.names, 'nhl') == null);
  // team totals: TOR ends on 3 or 4
  const pW = ml.p, tt = (pick, team = 'TOR') => T(tp(`${team} Team Total`, pick, team));
  const o35 = tt('Over 3.5'), u35 = tt('Under 3.5'), o3 = tt('Over 3'), u45 = tt('Under 4.5'), o45 = tt('Over 4.5'), bo35 = tt('Over 3.5', 'BOS');
  check(`NHL ${nm}: TOR Team Total Over 3.5 = TOR's win chance, "goes to 4 if TOR wins"`, o35 && !o35.done && near(o35.p, pW, 1e-9) && o35.txt.includes(`${lvl}: TOR's total goes to 4 if TOR wins, stays on 3 if not`), [pct(o35), o35 && o35.txt]);
  check(`NHL ${nm}: … its numbers: has 3, more = the win chance, no clock`, o35.nums && o35.nums.have === 3 && near(o35.nums.more, pW, 1e-9) && o35.nums.secs == null && o35.nums.ticks === false && o35.nums.spread?.d === 'b', o35.nums);
  check(`NHL ${nm}: … its calm band "likely 3–4"`, JSON.stringify(S.bandOf(o35.nums)) === '[3,4]', S.bandOf(o35.nums));
  check(`NHL ${nm}: Under 3.5 is the other side, BOS's Over 3.5 BOS's win chance`, near(u35.p, 1 - pW, 1e-9) && near(bo35.p, mlB.p, 1e-9) && /BOS's total goes to 4 if BOS wins/.test(bo35.txt), [pct(u35), pct(bo35)]);
  check(`NHL ${nm}: Over 3 (whole line) = a win, or a push on a loss`, near(o3.p, pW + 0.5 * (1 - pW), 1e-9), pct(o3));
  check(`NHL ${nm}: Under 4.5 won and Over 4.5 lost at once ("ends on 3 or 4")`, u45 && u45.done === 'won' && o45 && o45.done === 'lost' && /ends on 3 or 4/.test(u45.txt), [u45 && u45.txt, o45 && o45.done]);
  check(`NHL ${nm}: scoreDecided — Under 4.5 won, Over 4.5 lost, Over 3.5 open; the game's Over 6.5 won, Over 7.5 lost, Under 6.5 lost`,
    S.scoreDecided(tp('TOR Team Total', 'Under 4.5', 'TOR'), 'Under 4.5', g, nhlRec.names, 'nhl') === 'won' && S.scoreDecided(tp('TOR Team Total', 'Over 4.5', 'TOR'), 'Over 4.5', g, nhlRec.names, 'nhl') === 'lost'
    && S.scoreDecided(tp('TOR Team Total', 'Over 3.5', 'TOR'), 'Over 3.5', g, nhlRec.names, 'nhl') == null && S.scoreDecided(tp('Total Goals', 'Over 6.5', 'game'), 'Over 6.5', g, nhlRec.names, 'nhl') === 'won'
    && S.scoreDecided(tp('Total Goals', 'Over 7.5', 'game'), 'Over 7.5', g, nhlRec.names, 'nhl') === 'lost' && S.scoreDecided(tp('Total Goals', 'Under 6.5', 'game'), 'Under 6.5', g, nhlRec.names, 'nhl') === 'lost');
  const tot = T(tp('Total Goals', 'Over 6.5', 'game')), regTot = T(tp('Total Goals (Regulation)', 'Under 6.5', 'game'));
  check(`NHL ${nm}: the game's total — one goal more, 7 in all (as 1.27.1)`, tot && tot.done === 'won' && /7 in all/.test(tot.txt), tot && tot.txt);
  check(`NHL ${nm}: a regulation-only total is regulation's 6 — never "one more goal decides it"`, regTot && regTot.done === 'won' && !/one more goal/.test(regTot.txt), regTot && regTot.txt);
  const so = /shoot-out/.test(lvl);
  check(`NHL ${nm}: ${so ? 'the shoot-out: no clock, no minutes in the words' : 'overtime keeps its clock in the moneyline\'s words'}`, so ? !/\d:\d\d|min left/.test(ml.txt + o35.txt) && ml.nums?.secs == null && /a shoot-out decides it/.test(ml.txt) : /left/.test(ml.txt), ml.txt);
  if (nm === 'End 3rd' || nm === 'SO') {
    const P = S.projLive(nhlRec);
    check(`NHL ${nm}: the Projections tab's Final — each side now › now + its win chance (adding to 7), nothing to tick`, P && P.fin && P.fin.have.join() === '3,3' && near(P.fin.more[0] + P.fin.more[1], 1, 1e-9) && near(P.fin.more[1], pW, 1e-6) && P.fin.secs == null, P && P.fin);
    if (nm === 'SO') check('NHL SO: the Projections legend names the shoot-out, no clock', P && /a shoot-out to decide it/.test(P.legend) && !/data-s=/.test(P.legend), P && P.legend);
  }
}
{ // a reading made in this overtime: the tracker prices overtime at the plain rate (as 1.28) — the team totals and the Final follow the moneyline's price
  const g0 = G('nhl', 3, 3, 4, 'OT', 5, 0), rOT = REC('nhl', { away: 3.2, home: 3.7 }, nhlRec.pred.period_points, { away: 3, home: 3, period: 'OT', pnum: 4, clock: '5:00' }, +S.fracLeftRaw(g0, 'nhl').toFixed(4));
  const g = G('nhl', 3, 3, 4, 'OT', 3, 30); set(S, g, [...per3, ['OT', 0, 0]]);
  const ml = S.trackPick(tp('Moneyline', 'TOR', 'TOR'), false, rOT, g, []), o35 = S.trackPick(tp('TOR Team Total', 'Over 3.5', 'TOR'), false, rOT, g, []), bo = S.trackPick(tp('BOS Team Total', 'Over 3.5', 'BOS'), false, rOT, g, []);
  check('NHL OT, a reading made in it: TOR\'s Over 3.5 = the moneyline\'s TOR price, BOS\'s Over 3.5 the rest', ml && near(o35.p, ml.p, 1e-9) && near(bo.p, 1 - ml.p, 1e-9) && near(o35.nums.more, ml.p, 1e-9), [pct(ml), pct(o35), pct(bo)]);
  const P = S.projLive(rOT);
  check('… the Projections Final: TOR 3 › 3 + its win chance, BOS the rest (7 in all)', P && near(P.fin.more[1], ml.p, 1e-6) && near(P.fin.more[0], 1 - ml.p, 1e-6) && P.fin.secs == null, P && P.fin);
  const pl = S.trackPick(tp('Puck Line', 'TOR -1.5', 'TOR'), false, rOT, g, []);
  check('… and the −1.5 still lost at once, whatever the reading thought of overtime', pl && pl.done === 'lost', pl && pl.txt);
}
{ // the play-offs: period 5 is a second overtime, never a shoot-out
  const g = G('nhl', 3, 3, 5, '2OT', 12, 0, { seasonType: 'post' }); set(S, g, [...per3, ['OT', 0, 0], ['2OT', 0, 0]]);
  const ml = S.trackPick(tp('Moneyline', 'TOR', 'TOR'), false, nhlRec, g, []), pl = S.trackPick(tp('Puck Line', 'TOR -1.5', 'TOR'), false, nhlRec, g, []);
  check('NHL play-offs, 2nd overtime: no shoot-out in the words, the clock kept; −1.5 still lost', ml && !/shoot-out/.test(ml.txt) && /left/.test(ml.txt) && pl && pl.done === 'lost' && /level in overtime/.test(pl.txt), [ml && ml.txt, pl && pl.txt]);
}
{ // not level in regulation's end — regulation decided it: untouched (settled)
  const g = G('nhl', 2, 3, 3, 'End 3rd', 0, 0); set(S, g, [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 0, 1]]);
  const r = S.trackPick(tp('Puck Line', 'TOR -1.5', 'TOR'), false, nhlRec, g, []);
  check('NHL End 3rd 2-3: TOR −1.5 lost on regulation, as before', r && r.done === 'lost' && !/one goal decides/.test(r.txt), r && r.txt);
}

// ─────────────────────────────── 2. the pulled goalie ───────────────────────────────
check('the pulled goalie\'s constants: 150 s down 1, 240 s down 2, 85% of it empty, 14 and 6.4 goals a 60, a 120 s ramp before it (1.29 review)', S.PULL_SECS[1] === 150 && S.PULL_SECS[2] === 240 && S.PULL_SHARE === 0.85 && near(S.EN_RATE, 14 / 60) && near(S.X_RATE, 6.4 / 60) && S.PULL_RAMP === 120);
{
  const per = [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 0, 1]];
  // (1.65.0 (e): the pull is walked over the margin from 10:00 left in a one- or two-goal game — 4:40 down 1 and 6:10 down 2, outside
  //  1.29's ramp, are lifted now ('walk'); down 3 and level still are not)
  // (1.70.1 (n): the state walk (nhlWalkS) prices the whole rest of regulation by the game's state, the pull in it — en marks the price
  //  the pull moves only in 1.29's window, a side up 1 or 2 from 10:00 left; down 3 is walked (PULL_3, late) and level too, unflagged)
  for (const [m, s, a, h, lifted] of [[1, 30, 2, 3, true], [0, 45, 2, 3, true], [3, 30, 1, 3, true], [3, 0, 2, 3, 'ramp'], [4, 30, 1, 3, 'ramp'], [4, 40, 2, 3, 'walk'], [6, 10, 1, 3, 'walk'], [1, 0, 1, 4, false], [1, 30, 3, 3, false]]) {
    const g = G('nhl', a, h, 3, '3rd', m, s); set(S, g, per);
    const B = S.liveBase(nhlRec, g), tag = `BOS ${a} - TOR ${h}, 3rd ${m}:${String(s).padStart(2, '0')}`;
    const un = S.trackPick(tp('Total Goals', `Under ${a + h + 0.5}`, 'game'), false, nhlRec, g, []);
    check(`pulled goalie ${tag}: ${lifted === 'ramp' ? 'the ramp before the pull (1.29 review)' : lifted === 'walk' ? 'the pull still to come, walked (1.65.0 (e))' : lifted ? 'empty-net rates' : a === h ? 'level — walked, no pull in it to flag (1.70.1 (n))' : 'down 3 — walked, its late pull too, unflagged (1.70.1 (n))'}${lifted ? ', the line carries en' : ''}`, B && B.en === !!lifted && !!(un && un.en) === !!lifted, [B && B.en, un && un.en]);
    if (OLD) {
      set(OLD, g, per); const B0 = OLD.liveBase(nhlRec, g), u0 = OLD.trackPick(tp('Total Goals', `Under ${a + h + 0.5}`, 'game'), false, nhlRec, g, []);
      const Bn = S.liveBase(nhlRec, g, { noEn: true }), lead = a > h ? 0 : 1, trl = 1 - lead;
      if (lifted) {
        const sx = B.fNow * B.regMin * 60, P1 = S.PULL_SECS[Math.abs(a - h)], pulled = Math.min(sx, P1) * S.PULL_SHARE * Math.min(1, (P1 + S.PULL_RAMP - sx) / S.PULL_RAMP), f = pulled / sx;
        const wantA = B0.ra * (1 - f) + (lead === 0 ? S.EN_RATE : S.X_RATE) * pulled / 60, wantH = B0.rh * (1 - f) + (lead === 1 ? S.EN_RATE : S.X_RATE) * pulled / 60;
        const lA = B.ra - B0.ra, lH = B.rh - B0.rh, r29 = [lA / (wantA - B0.ra), lH / (wantH - B0.rh)];
        // (1.70.1 (n): the pull's own lift is the walk with it less the walk without it — the drift trigger's price, noEn: both sides lifted,
        //  the leader TOR (into the empty net) the more, and the goals into an empty net (enE) all the leader's while the other side trails;
        //  where 1.29 lifted in full, the lift on 1.28's own rest within what both seasons' final scoreboards show at these states — the
        //  leader 0.9–1.8× 1.29's own lift, the trailer 0.3–1.9× (its few goals: noisy) —: the leader 80–200%, the trailer 40–200%; it was
        //  65–300% and 35–300% in 1.70.1 (n)'s first build)
        const pA = B.ra - Bn.ra, pH = B.rh - Bn.rh, pl = [pA, pH], e = B.enE || [0, 0];
        const r29ok = r29[lead] >= 0.8 && r29[lead] <= 2 && r29[trl] >= 0.4 && r29[trl] <= 2;
        check(`pulled goalie ${tag}: the walk's pull lifts both sides, the leader TOR more, its goals into an empty net the leader's alone${lifted === true ? ' — the leader within 80–200% of 1.29\'s own lift, the trailer 40–200% (1.70.1 (n): as the final scoreboards show it at these states)' : ''}`, pA > 0 && pH > 0 && pl[lead] > pl[trl] && e[lead] > 0.02 && e[trl] < 0.01 && (lifted !== true || r29ok), [B0.ra, B.ra, Bn.ra, B0.rh, B.rh, Bn.rh, e, r29]);
        check(`pulled goalie ${tag}: the Under on the board's total is less sure than 1.28 had it`, un.p < u0.p - (lifted === true ? 0.05 : 0.02), [pct(u0), pct(un)]);
        const un0 = S.trackPick(tp('Total Goals', `Under ${a + h + 0.5}`, 'game'), false, nhlRec, g, [], { noEn: true });
        check(`pulled goalie ${tag}: without the empty net (the drift trigger's price) the walk with no pull — surer than the card, no en (1.70.1 (n): no longer 1.28's own)`, un0 && un0.p > un.p + 0.02 && !un0.en, [pct(u0), pct(un0), pct(un)]);
      } else if (a === h) check(`pulled goalie ${tag}: level — a level end goes to overtime and one more goal (1.63.1, otMix): the Under on the board's total can't win (1.70.1 (n): walked, no en)`, un && u0 && un.p < 0.05 && un.txt.replace(/~[\d.]+ more/, '') === `${u0.txt.replace(/~[\d.]+ more/, '')} · overtime if it ends level` && !un.en, [pct(u0), pct(un), un && un.txt]); // (the expected rest itself lifted)
      else check(`pulled goalie ${tag}: down 3 with 1:00 left — the walk's late pull lifts the trailer a little (PULL_3, measured), the Under within 5 points of 1.28's, its drift price the walk without it`, un && u0 && Math.abs(un.p - u0.p) < 0.05 && B.rh >= Bn.rh && B.ra >= Bn.ra - 1e-12 && B.rh - Bn.rh < 0.06, [pct(u0), pct(un), B0.rh, B.rh, Bn.rh]);
    }
  }
  const g = G('nhl', 2, 3, 3, '3rd', 1, 30); set(S, g, per);
  const un = S.trackPick(tp('Total Goals', 'Under 5.5', 'game'), false, nhlRec, g, []);
  check('pulled goalie (s10): Under 5.5 at 2-3 with 1:30 left no longer 80.7% / "expected ~0.2 more"', un && pct(un) < 75 && !/expected ~0\.2 more/.test(un.txt), [pct(un), un && un.txt]);
  const P = S.projLive(nhlRec);
  if (OLD) { set(OLD, g, per); const P0 = OLD.projLive(nhlRec), B = S.liveBase(nhlRec, g), row = nhlRec.pred.period_points[2], x = P.part(row), x0 = P0.part(row);
    check('pulled goalie: the 3rd period being played takes the walk\'s whole rest, the empty net in it — the parts add up to the Final (1.70.1 (n))', x && x0 && x.state === 'live' && near(x.more[0], B.ra, 1e-9) && near(x.more[1], B.rh, 1e-9) && x.more[1] > x0.more[1], [x0 && x0.more, x && x.more, B.ra, B.rh]); }
  const src = require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  // (1.29 review: the drift trigger used to leave out every line the empty net priced, so a goal that sank a pick in the last minutes
  // started no fresh reading — now it measures the slip on the price without the empty net, and leaves out only the new extras maths)
  check('the live check\'s drift trigger measures a line the empty net priced without the empty net (a goal still starts a fresh reading), and leaves out lines the new extras / overtime maths priced', /let st = anchorLive\(trackPick\(t, isProp, base, game, cur\.liveBox\), t\); if \((?:st\?\.en|\(st\?\.en \|\| st\?\.gl\)) && !st\.done\) st = anchorLive\(trackPick\(t, isProp, base, game, cur\.liveBox, \{ noEn: (?:true|!!st\.en, noLearn: !!st\.gl) \}\), t\);/.test(src) /* (1.66.0 (b) review: also a line only college basketball's learnt rest moved — gl, priced again with noLearn) */ && /\.filter\(x => x\.st && !x\.st\.done && !x\.st\.xo && shownConf\(x\.t\) - x\.st\.p \* 100 >= SLIP_PTS\)/.test(src));
  for (const [gg, w] of [[G('nhl', 3, 3, 4, 'OT', 1, 30), 'overtime'], [G('nhl', 2, 3, 3, 'End 3rd', 0, 0), 'End 3rd']]) { set(S, gg, per); const B = S.liveBase(nhlRec, gg); check(`pulled goalie: never in ${w}`, !B || !B.en); }
}

// ─────────────────────────────── 3. baseball's extra innings ───────────────────────────────
const mlbRec = REC('mlb', { away: 4.0, home: 3.9 }, [{ period: 'F5', away: 2.2, home: 2.1 }], { away: 3, home: 3, period: 'Top 8th', pnum: 8, clock: null }, 0.17);
const ncRec = { ...REC('ncaabb', { away: 6, home: 5.5 }, [], { away: 3, home: 3, period: 'Top 8th', pnum: 8, clock: null }, 0.17) };
const inn = n => Array.from({ length: n }, (_, i) => [String(i + 1), i === 0 ? 3 : 0, i === 0 ? 3 : 0]);
{
  check('XI_RUNS_MLB is 1.1 a half-inning (the runner on 2nd); college and MLB\'s play-offs play a plain one', S.XI_RUNS_MLB === 1.1 && S.xiRuns('mlb', { seasonType: 'regular' }) === 1.1 && near(S.xiRuns('ncaabb', {}), 11 / 18) && near(S.xiRuns('mlb', { seasonType: 'post' }), 8.8 / 18));
  const F = (pn, more = {}) => S.fracLeftRaw(G('mlb', 3, 3, 10, pn, null, null, more), 'mlb');
  check('fracLeftRaw in an extra inning: the top 1/9, the bottom 1/18, the middle 1/18, the end of a level one 1/9 (the next, whole)', near(F('Top 10th'), 1 / 9) && near(F('Bot 10th'), 1 / 18) && near(F('Bottom 10th'), 1 / 18) && near(F('Mid 10th'), 1 / 18) && near(F('End 10th'), 1 / 9), [F('Top 10th'), F('Bot 10th'), F('Mid 10th'), F('End 10th')]);
  S.cur.game = G('mlb', 3, 3, 10, '10th', null, null); S.cur.livePeriods = rows([...inn(9), ['10', 0, null]]);
  check('… with no half in Real\'s words: the inning\'s row — the home score still null → the top (1/9)', near(S.fracLeftRaw(S.cur.game, 'mlb'), 1 / 9), S.xiLeft(S.cur.game, 'mlb'));
  S.cur.livePeriods = rows([...inn(9), ['10', 0, 0]]);
  check('… the home score a number → the bottom (1/18)', near(S.fracLeftRaw(S.cur.game, 'mlb'), 1 / 18), S.xiLeft(S.cur.game, 'mlb'));
  S.extBase.set('mlb:77', { at: Date.now(), inning: 10, half: 'top', outs: 1, a: 3, h: 3 }); S.cur.livePeriods = [];
  check('… ESPN\'s half and outs when they are this inning\'s: top, 1 out → (2/3 + 1) / 18', near(S.fracLeftRaw(G('mlb', 3, 3, 10, '10th', null, null), 'mlb'), (2 / 3 + 1) / 18), S.xiLeft(G('mlb', 3, 3, 10, '10th', null, null), 'mlb'));
  S.extBase.clear();
  check('… regulation untouched: the 5th as 1.28 (fracLeft)', OLD ? S.fracLeftRaw(G('mlb', 3, 3, 5, 'Top 5th', null, null), 'mlb') === OLD.fracLeftRaw(G('mlb', 3, 3, 5, 'Top 5th', null, null), 'mlb') : true);
  for (const [pn, ra, rh, txt] of [['Top 10th', 1.1, 1.1, 'top 10th · extra innings'], ['Bot 12th', 0, 1.1, 'bottom 12th · extra innings']]) {
    const g = G('mlb', 5, 3, +pn.match(/\d+/)[0], pn, null, null); set(S, g, inn(9));
    const B = S.liveBase(mlbRec, g);
    check(`MLB ${pn} NYY 5-3: each side's half-inning at 1.1 — away ${ra}, home ${rh}; the words "${txt}"`, B && near(B.ra, ra) && near(B.rh, rh) && B.left === txt, B && [B.ra, B.rh, B.left]);
  }
  { const g = G('ncaabb', 5, 3, 10, 'Top 10th', null, null); set(S, g, inn(9)); const B = S.liveBase(ncRec, g);
    check('college Top 10th: a plain half-inning a side (11 / 18)', B && near(B.ra, 11 / 18) && near(B.rh, 11 / 18), B && [B.ra, B.rh]); }
  const g = G('mlb', 5, 3, 10, 'Top 10th', null, null); set(S, g, inn(9));
  const ml = S.trackPick(tp('Moneyline', 'NYY', 'NYY'), false, mlbRec, g, []), rl = S.trackPick(tp('Run Line', 'BOS +1.5', 'BOS'), false, mlbRec, g, []), ov = S.trackPick(tp('Total Runs', 'Over 8.5', 'game'), false, mlbRec, g, []);
  check('MLB Top 10th NYY 5-3 (mlb1): no longer Moneyline 97.6% / BOS +1.5 7.0% / Over 8.5 14.2%', pct(ml) < 92 && pct(ml) > 70 && pct(rl) > 20 && pct(rl) < 50 && pct(ov) > 50, [pct(ml), pct(rl), pct(ov)]);
  const g2 = G('mlb', 5, 3, 12, 'Bot 12th', null, null); set(S, g2, inn(9));
  const ml2 = S.trackPick(tp('Moneyline', 'NYY', 'NYY'), false, mlbRec, g2, []), ov2 = S.trackPick(tp('Total Runs', 'Over 8.5', 'game'), false, mlbRec, g2, []);
  check('MLB Bot 12th NYY 5-3: only BOS bats — NYY wins unless BOS scores 2+ (between 60% and 90%); Over 8.5 = BOS scoring at all', pct(ml2) > 60 && pct(ml2) < 90 && pct(ov2) > 30 && pct(ov2) < 75, [pct(ml2), pct(ov2)]);
}

// ─────────────────────────────── 4. a baseball game level from the 9th on ───────────────────────────────
{
  const g = G('mlb', 3, 3, 9, 'Bot 9th', null, null); set(S, g, inn(9));
  const T = pick => S.trackPick(tp('Total Runs', pick, 'game'), false, mlbRec, g, []);
  const o75 = T('Over 7.5'), u75 = T('Under 7.5'), o65 = T('Over 6.5');
  check('MLB Bot 9th 3-3 (mlb4): the board\'s total — "6 so far — level in the 9th, at least one more to come"', o75 && o75.txt.startsWith('6 so far — level in the 9th, at least one more to come') && o75.nums.have === 6, o75 && o75.txt);
  check('… what is still to come: at least one run expected (more ≥ 1), its band from the very distribution its price reads', o75.nums.more >= 1 && o75.nums.spread?.d === 'b' && S.bandOf(o75.nums)[0] >= 7, [o75.nums.more, S.bandOf(o75.nums)]);
  check('… Over 7.5 no longer 19.7% (a walk-off single ends it at 7, extra innings go on); Over + Under = 1', pct(o75) > 40 && near(o75.p + u75.p, 1, 1e-9), [pct(o75), pct(u75)]);
  check('… Over 6.5 won at once ("at least one more run")', o65 && o65.done === 'won' && /at least one more run/.test(o65.txt), o65 && o65.txt);
  const ml = S.trackPick(tp('Moneyline', 'NYY', 'NYY'), false, mlbRec, g, []);
  if (OLD) { set(OLD, g, inn(9)); const m0 = OLD.trackPick(tp('Moneyline', 'NYY', 'NYY'), false, mlbRec, g, []); check('… the moneyline (1.43, a gap 1.29 left): from the game\'s own outcomes once the 9th\'s top is over — the away side bats no more, the home side\'s half to its walk-off, extra innings: NYY ~1 in 3, as a tied road side in the bottom of the 9th is (1.28: a coin flip)', near(m0.p, 0.5, 0.03) && ml.p > 0.28 && ml.p < 0.42 && ml.xo === true, [pct(m0), pct(ml)]); set(S, g, inn(9)); }
  const rl = S.trackPick(tp('Run Line', 'BOS +1.5', 'BOS'), false, mlbRec, g, []), rlm = S.trackPick(tp('Run Line', 'NYY -1.5', 'NYY'), false, mlbRec, g, []);
  check('… the run line plays on: BOS +1.5 and NYY −1.5 add to 1 (a level end no longer counts as BOS\'s)', rl && rlm && near(rl.p + rlm.p, 1, 1e-9) && rl.p < 0.97, [pct(rl), pct(rlm)]);
  const g10 = G('mlb', 3, 3, 10, 'Top 10th', null, null); set(S, g10, inn(9));
  const o85 = S.trackPick(tp('Total Runs', 'Over 8.5', 'game'), false, mlbRec, g10, []);
  check('MLB Top 10th 3-3: "6 so far — level in the 10th", ~3 runs still expected (both halves with their runner, played on)', o85 && /^6 so far — level in the 10th/.test(o85.txt) && o85.nums.more > 2.5 && o85.nums.more < 4.5, [o85 && o85.nums.more, o85 && o85.txt]);
  const C = S.xiPlayOn('mlb', g10, false);
  { const sm = [...C.mar.values()].reduce((u, p) => u + p, 0), P = ok => [...C.mar].reduce((u, [x, p]) => u + (ok(x) ? p : 0), 0), hw = P(x => x < 0), h2 = P(x => x <= -2), a2 = P(x => x >= 2);
    // (1.29 review: the home half ends at the winning run — a walk-off wins by one unless it is a home run; the away side's wins are played out)
    check('xiPlayOn: the deciding inning\'s margin is never 0, its chances add to 1, the runs it adds have a mean of 2–4', ![...C.mar.keys()].includes(0) && near(sm, 1, 1e-6) && C.mean > 2 && C.mean < 4, [sm, C.mean]);
    check('xiPlayOn (1.29 review, the walk-off): the home side wins by 2+ in under 12% (a multi-run walk-off home run), the away side by 2+ far more often; either side wins 40–60%', h2 < 0.12 && a2 > h2 + 0.1 && hw > 0.4 && hw < 0.6, [Math.round(h2 * 1000) / 10, Math.round(a2 * 1000) / 10, Math.round(hw * 1000) / 10]);
    const big = S.woHalf('mlb', 0.55, 99, false), sd = new Map(S.sideDist('mlb', 0.55, null, false)), sb = [...big.values()].reduce((u, p) => u + p, 0);
    check('woHalf: its chances add to 1; a lead out of reach is sideDist\'s own half-inning', near(sb, 1, 1e-6) && [...sd].every(([x, p]) => near(big.get(x) || 0, p, 1e-9)), sb);
    const w1 = S.woHalf('mlb', 0.55, 1, false), ws = [...w1.values()].reduce((u, p) => u + p, 0);
    check('woHalf needing 1 (level): it ends at 0 or 1 run, or more only off a home run (a small share)', near(ws, 1, 1e-6) && (w1.get(0) || 0) > 0.5 && (w1.get(1) || 0) > 0.2 && [...w1].filter(([x]) => x >= 2).reduce((u, [, p]) => u + p, 0) < 0.1, [...w1].map(([x, p]) => `${x}:${Math.round(p * 1000) / 10}`)); }
  // "decided by 1 or fewer" level at the end of the 9th: the whole game played on by its rules (xiGame) — 1.29 review: the home side's
  // half ends at the winning run, so a one-run end is MORE likely than 1.28's symmetric plain inning had it (63% against 48.6%), never less
  const D1 = S.xiPlayOn('mlb', g, false).mar; let hit1 = 0, all1 = 0; for (const [x, q] of D1) { all1 += q; if (Math.abs(x) <= 1) hit1 += q; }
  const ge = G('mlb', 3, 3, 9, 'End 9th', null, null); set(S, ge, inn(9));
  const dec = S.trackPick(tp('Game decided by 1 or fewer', 'Yes', 'game', 'other'), false, mlbRec, ge, []);
  check('"decided by 1 or fewer" level in the 9th: priced (a level end decided by the next extra inning that isn\'t level — a walk-off by one)', dec && !dec.done && dec.p > 0.5 && dec.p < 0.8 && hit1 / all1 > 0.5 && hit1 / all1 < 0.8 && dec.xo, [pct(dec), Math.round(hit1 / all1 * 1000) / 10]);
  if (OLD) { set(OLD, ge, inn(9)); const d0 = OLD.trackPick(tp('Game decided by 1 or fewer', 'Yes', 'game', 'other'), false, mlbRec, ge, []); check('… against 1.28\'s symmetric plain inning (F4 of the review: 1.29 had moved it the wrong way): a walk-off makes one-run ends likelier', d0 && dec.p > d0.p + 0.05, [pct(d0), pct(dec)]); }
  for (const [pn, ww] of [['Top 10th', 10], ['Bot 9th', 9], ['Top 9th', 9]]) {
    const gg = G('mlb', 3, 3, ww, pn, null, null); set(S, gg, ww === 9 && /^Top/.test(pn) ? inn(8).concat([['9', 0, null]]) : inn(9));
    const d1 = S.trackPick(tp('Game decided by 1 or fewer', 'Yes', 'game', 'other'), false, mlbRec, gg, []);
    check(`"decided by 1 or fewer" level, ${pn}: 55–75% (a walk-off by one), never the 40% a symmetric margin gave`, d1 && pct(d1) > 55 && pct(d1) < 75, d1 && pct(d1));
  }
}

// ─────────────────────────────── 5. soccer's Projections tab ───────────────────────────────
{
  const socRec = REC('soccer', { away: 1.4, home: 0.8 }, [{ period: 'H1', away: 0.6, home: 0.35 }, { period: 'H2', away: 0.8, home: 0.45 }], { away: 0, home: 0, period: '1st Half', pnum: 1, clock: '30' }, +S.fracLeftRaw(G('soccer', 0, 0, 1, '1st Half', 30, 0), 'soccer').toFixed(4));
  for (const [nm, g, per] of [['66\' FUL 1-0', G('soccer', 1, 0, 2, '2nd Half', 66, 0), [['1st Half', 1, 0], ['2nd Half', 0, 0]]], ['75\' FUL 1-3', G('soccer', 1, 3, 2, '2nd Half', 75, 0), [['1st Half', 1, 0], ['2nd Half', 0, 3]]]]) {
    set(S, g, per); const P = S.projLive(socRec), h1 = P.part(socRec.pred.period_points[0]), h2 = P.part(socRec.pred.period_points[1]);
    const sum = i => h1.got[i] + h2.have[i] + h2.more[i], fin = i => P.fin.have[i] + P.fin.more[i];
    check(`soccer ${nm}: the 2nd half being played takes the Final's rest — H1 + H2 = Final`, h1.state === 'done' && h2.state === 'live' && near(sum(0), fin(0), 1e-9) && near(sum(1), fin(1), 1e-9), [h2.more, P.fin.more]);
  }
  const g = G('soccer', 1, 0, 1, '1st Half', 30, 0); set(S, g, [['1st Half', 1, 0]]);
  const rec2 = { ...socRec, live: undefined, fracRaw: 1, frac: 1 }; delete rec2.live;
  const P = S.projLive(rec2), h1 = P.part(rec2.pred.period_points[0]), B = S.liveBase(rec2, g);
  check('soccer 30\' (1st half being played): its part takes a share of the Final\'s rest, below the whole', h1 && h1.state === 'live' && h1.more[0] > 0 && h1.more[0] < B.ra && near(h1.more[0] / B.ra, h1.more[1] / B.rh, 1e-9), [h1 && h1.more, B.ra, B.rh]);
}

// ─────────────────────────────── 6. the band of a fixed distribution ───────────────────────────────
check('bandOf a fixed distribution (d "b"): 3 + {0: ½, 1: ½} → 3–4, never scaled by the time left', JSON.stringify(S.bandOf({ kind: 'count', have: 3, more: 0.5, spread: { d: 'b', v: [[0, 0.5], [1, 0.5]] } }, 0.2)) === '[3,4]');
check('bandOf "b": a margin −1 / +1 → −1 to +1; a one-sided one → that end only', JSON.stringify(S.bandOf({ kind: 'margin', have: 0, more: 0, spread: { d: 'b', v: [[-1, 0.4], [1, 0.6]] } })) === '[-1,1]' && JSON.stringify(S.bandOf({ kind: 'count', have: 3, more: 0, spread: { d: 'b', v: [[0, 0.95], [1, 0.05]] } })) === '[3,3]');
check('bandOf "b" with nothing usable → no band', S.bandOf({ kind: 'count', have: 3, more: 0, spread: { d: 'b', v: [] } }) == null && S.bandOf({ kind: 'count', have: 3, more: 0, spread: { d: 'b', v: [['x', 1]] } }) == null);

// ─────────────────────────────── 6b. the review's findings (1.29 review) ───────────────────────────────
{ // F2 / F3 / F4: a baseball game level from the 9th on, played by its rules — the home half ends at the winning run (a walk-off)
  const g = G('mlb', 3, 3, 9, 'Bot 9th', null, null); set(S, g, inn(9));
  const T = (m, pick, team = 'game') => S.trackPick(tp(m, pick, team), false, mlbRec, g, []);
  const o75 = T('Total Runs', 'Over 7.5'), o85 = T('Total Runs', 'Over 8.5'), rlH = T('Run Line', 'BOS -1.5', 'BOS'), rlA = T('Run Line', 'NYY +1.5', 'NYY');
  check('F2: MLB Bot 9th 3-3 — Over 7.5 40–55% (a walk-off single ends it at 7; was ~70%), Over 8.5 25–45%', pct(o75) > 40 && pct(o75) < 55 && pct(o85) > 25 && pct(o85) < 45, [pct(o75), pct(o85)]);
  check('F3: MLB Bot 9th 3-3 — the home side −1.5 under 12% (a walk-off wins by one unless it is a home run), the away +1.5 the rest', pct(rlH) < 12 && near(rlH.p + rlA.p, 1, 1e-9), [pct(rlH), pct(rlA)]);
  const g10 = G('mlb', 3, 3, 10, 'Top 10th', null, null); set(S, g10, inn(9));
  const T10 = (m, pick, team = 'game') => S.trackPick(tp(m, pick, team), false, mlbRec, g10, []);
  const hm = T10('Run Line', 'BOS -1.5', 'BOS'), ap = T10('Run Line', 'NYY +1.5', 'NYY'), am = T10('Run Line', 'NYY -1.5', 'NYY'), hp = T10('Run Line', 'BOS +1.5', 'BOS'), ml = T10('Moneyline', 'BOS', 'BOS');
  check('F3: MLB Top 10th 3-3 — BOS (home) −1.5 5–10%, NYY +1.5 90–95% (was ~29% / ~71%, a symmetric margin)', pct(hm) > 5 && pct(hm) < 10 && pct(ap) > 90 && pct(ap) < 95 && near(hm.p + ap.p, 1, 1e-9), [pct(hm), pct(ap)]);
  check('F3: … NYY (away) −1.5 20–40%, BOS +1.5 the rest; the moneyline still near even', pct(am) > 20 && pct(am) < 40 && near(am.p + hp.p, 1, 1e-9) && pct(ml) > 40 && pct(ml) < 60, [pct(am), pct(hp), pct(ml)]);
  check('F12: these lines carry xo (priced by the extras maths — the drift trigger leaves them alone)', hm.xo && ap.xo && o75.xo && o85.xo && rlH.xo, [hm.xo, o75.xo, rlH.xo]);
  set(S, g, inn(9)); const ml9 = T('Moneyline', 'NYY', 'NYY');
  check('F12: … the 9th\'s moneyline (1.43: once the 9th\'s top is over, priced from the game\'s outcomes) carries xo where it is — never the drift trigger on that maths alone', ml9 && (ml9.xo === true) === /^(mid|bot)/i.test(String(g?.periodName || '')));
  const g5 = G('mlb', 3, 2, 5, 'Bot 5th', null, null); set(S, g5, [['1', 1, 0], ['2', 0, 1], ['3', 2, 0], ['4', 0, 1], ['5', 0, 0]]);
  const preRec = REC('mlb', { away: 4.6, home: 4.2 }, []), r5 = S.trackPick(tp('Total Runs', 'Over 8.5', 'game'), false, preRec, g5, []), rl5 = S.trackPick(tp('Run Line', 'BOS +1.5', 'BOS'), false, preRec, g5, []);
  check('F12: … nor a regulation line in the 5th', r5 && !r5.xo && rl5 && !rl5.xo, [r5 && r5.xo, rl5 && rl5.xo]);
  { // (re-check: level at "End 9th" the inning still to play is the 10th — an extra inning with its runner on 2nd, priced as the top of the 10th, never as a plain 9th)
    const gE = G('mlb', 3, 3, 9, 'End 9th', null, null), gT = G('mlb', 3, 3, 10, 'Top 10th', null, null), pE = inn(9), pT = inn(9).concat([['10', null, null]]);
    const at = (gg, pp, m, pick, team = 'game') => { set(S, gg, pp); return S.trackPick(tp(m, pick, team), false, preRec, gg, []); };
    const same = [['Total Runs', 'Over 7.5'], ['Total Runs', 'Under 8.5'], ['Run Line', 'BOS -1.5', 'BOS'], ['Run Line', 'NYY +1.5', 'NYY'], ['NYY Team Total', 'Over 3.5', 'NYY']].map(([m, pk, tm]) => [at(gE, pE, m, pk, tm), at(gT, pT, m, pk, tm)]);
    check('re-check: MLB "End 9th" 3-3 — totals, run lines and team totals priced as the top of the 10th (its runner on 2nd), not a plain 9th', same.every(([e, t]) => e && t && !e.done && near(e.p, t.p, 1e-9) && e.xo), same.map(([e, t]) => `${pct(e)}/${pct(t)}`).join(' '));
  }
  // the Projections tab's Final level from the 9th on: the same whole game as the total
  set(S, g, inn(9)); const P = S.projLive(mlbRec), B = S.liveBase(mlbRec, g), X = S.xiGame(mlbRec, g, B, false);
  check('F2: the Projections tab\'s Final in a level 9th — what each side still adds, from the walk-off-aware game (xiGame)', P && X && near(P.fin.more[0], X.ea, 1e-9) && near(P.fin.more[1], X.eh, 1e-9) && near(X.ea + X.eh, o75.nums.more, 1e-6), [P && P.fin.more, X && [X.ea, X.eh], o75.nums.more]);
}
{ // F1: a reading made level in the 9th (or in extra innings): its projected rest already holds the extra innings — never added twice
  for (const [pn, pnum, sport, A, H] of [['Bot 9th', 9, 'mlb', 4.25, 4.25], ['Top 10th', 10, 'mlb', 4.2, 4.3], ['Bot 9th', 9, 'ncaabb', 4.5, 4.5]]) {
    const g = G(sport, 3, 3, pnum, pn, null, null), rest = (A - 3) + (H - 3);
    set(S, g, inn(9)); const rec = REC(sport, { away: A, home: H }, [], { away: 3, home: 3, period: pn, pnum, clock: '' }, +S.fracLeftRaw(g, sport).toFixed(4));
    const o = S.trackPick(tp('Total Runs', 'Over 7.5', 'game'), false, rec, g, []);
    const reach = sport === 'mlb'; // (college's plain half-inning, cut short by the walk-off, can't reach 2.5 from a level bottom 9th: the most it can, under the reading's)
    check(`F1: ${sport} reading made at ${pn} 3-3 projecting ${rest} more — still ${rest} more at that moment (was ~3.5: the inning played, then extra innings again)`, o && (reach ? near(o.nums.more, rest, 0.02) : o.nums.more < rest && o.nums.more > 1.8), o && o.nums.more);
    const gm = G(sport, 4, 3, pnum, pn, null, null); set(S, gm, inn(9).map(r => (r[0] === String(pnum > 9 ? 9 : 8) ? [r[0], r[1] + 1, r[2]] : r)));
    const B = S.liveBase(rec, gm);
    check(`F1: … once the score moves (4-3), the reading's view is dropped (xiView null)`, S.xiView(rec, sport, gm, B, false) == null);
  }
}
{ // 1.43 re-review: the 9th's moneyline — a reading made level in the 9th keeps its own view (as the moneyline in extra innings does), and the bottom half is read as xiGame reads it
  const g = G('mlb', 3, 3, 9, 'Bot 9th', null, null); set(S, g, inn(9));
  const recV = REC('mlb', { away: 3.9, home: 4.6 }, [], { away: 3, home: 3, period: 'Bot 9th', pnum: 9, clock: '' }, +S.fracLeftRaw(g, 'mlb').toFixed(4));
  const B = S.liveBase(recV, g), X = S.xiGame(recV, g, B, false);
  const mv = S.trackPick(tp('Moneyline', 'BOS', 'BOS'), false, recV, g, []);
  check('1.43 re-review: a reading made level at "Bot 9th" (its view set) — the moneyline keeps the plain price that follows the reading (never xiGame\'s view floor, ~55% whatever it projects), no xo', X && X.view && mv && mv.xo !== true && pct(mv) > 56, [X && !!X.view, mv && mv.xo, pct(mv)]);
  const recV2 = REC('mlb', { away: 3.2, home: 3.9 }, [], { away: 3, home: 3, period: 'Bot 9th', pnum: 9, clock: '' }, +S.fracLeftRaw(g, 'mlb').toFixed(4));
  const mv2 = S.trackPick(tp('Moneyline', 'BOS', 'BOS'), false, recV2, g, []);
  check('… and moves with what the reading projects (two projections, two prices)', mv2 && Math.abs(mv2.p - mv.p) > 0.01, [pct(mv), pct(mv2)]);
  const bot = S.trackPick(tp('Moneyline', 'NYY', 'NYY'), false, mlbRec, g, []);
  const g9 = G('mlb', 3, 3, 9, '9th', null, null); set(S, g9, inn(9)); // (Real says only "9th"; the 9th's row already holds the home side's half)
  const row = S.trackPick(tp('Moneyline', 'NYY', 'NYY'), false, mlbRec, g9, []);
  check('1.43 re-review: "9th" with the 9th\'s row holding a home score — the bottom half, as xiGame reads it: the moneyline priced as at "Bot 9th" (as the run lines are), xo', row && bot && near(row.p, bot.p, 1e-9) && row.xo === true, [pct(row), pct(bot)]);
  set(S, g9, inn(8).concat([['9', 0, null]])); const top = S.trackPick(tp('Moneyline', 'NYY', 'NYY'), false, mlbRec, g9, []);
  check('… with only the away side\'s 9th in the row (the top) — not the bottom\'s price, no xo', top && top.xo !== true && Math.abs(top.p - bot.p) > 0.05, [pct(top), pct(bot)]);
}
{ // F5 / F7: the NHL level in overtime (or at "End 3rd" / the shoot-out) — a whole puck line ±1 can push: never settled at once
  for (const [nm, [g, per]] of Object.entries(nhlStates)) {
    set(S, g, per);
    const T = (pick, team) => S.trackPick(tp('Puck Line', pick, team), false, nhlRec, g, []);
    const pW = S.trackPick(tp('Moneyline', 'TOR', 'TOR'), false, nhlRec, g, []).p;
    const m1 = T('TOR -1', 'TOR'), p1 = T('TOR +1', 'TOR'), bm1 = T('BOS -1', 'BOS'), bp1 = T('BOS +1', 'BOS');
    check(`F5/F7 NHL ${nm}: TOR −1 open — a TOR win by one pushes (½ of the win chance), never "lost" at once`, m1 && !m1.done && near(m1.p, 0.5 * pW, 1e-9), [m1 && m1.done, pct(m1)]);
    check(`F5/F7 NHL ${nm}: TOR +1 open — a win, or a push on a one-goal loss; BOS ±1 the same way round`, p1 && !p1.done && near(p1.p, pW + 0.5 * (1 - pW), 1e-9) && bm1 && !bm1.done && near(bm1.p, 0.5 * (1 - pW), 1e-9) && bp1 && !bp1.done && near(bp1.p, (1 - pW) + 0.5 * pW, 1e-9), [pct(p1), pct(bm1), pct(bp1)]);
    check(`F5/F7 NHL ${nm}: scoreDecided leaves ±1 open (it only settles past 1)`, ['TOR -1', 'TOR +1', 'BOS -1', 'BOS +1'].every(pk => S.scoreDecided(tp('Puck Line', pk, pk.slice(0, 3)), pk, g, nhlRec.names, 'nhl') == null));
    check(`F12 NHL ${nm}: the ±1 lines and the team totals carry xo; the moneyline doesn't`, m1.xo && S.trackPick(tp('TOR Team Total', 'Over 3.5', 'TOR'), false, nhlRec, g, []).xo && !S.trackPick(tp('Moneyline', 'TOR', 'TOR'), false, nhlRec, g, []).xo);
    // (re-check: a ±0.5 line level in overtime is the win price now — 1.28 had TOR +0.5 at 86% in OT — so it carries xo too; a +0 line is the moneyline's own price and doesn't)
    const h05 = T('TOR +0.5', 'TOR'), m05 = T('BOS -0.5', 'BOS'), h0 = T('TOR +0', 'TOR');
    check(`F12 NHL ${nm}: a ±0.5 puck line (re-priced to the win chance) carries xo; a +0 line (the moneyline's price, as 1.28) doesn't`, h05 && h05.xo && !h05.done && m05 && m05.xo && h0 && !h0.xo && near(h0.p, pW, 1e-12), [h05 && h05.xo, m05 && m05.xo, h0 && h0.xo, pct(h0)]);
  }
}
{ // F9 / F10 / F11: the shoot-out
  const [g, per] = nhlStates.SO; set(S, g, per);
  const box = [{ player: { firstName: 'Auston', lastName: 'Matthews' }, teamId: 2, statValues: [{ label: 'sog', value: 3 }, { label: 'g', value: 1 }] }, ...[1, 2, 3].map(i => ({ player: { firstName: 'P', lastName: `Pad${i}` }, teamId: 1, statValues: [{ label: 'sog', value: 1 }] }))];
  const pr = { player: 'Auston Matthews', market: 'Shots on Goal', pick: 'over', line: 3.5, confidence: 60, projection: 4.1 };
  const r = S.trackPick(pr, true, nhlRec, g, box);
  check('F9 NHL SO: a player\'s prop is final (nothing in the shoot-out counts) — "finished with 3 — a shoot-out decides the game", lost', r && r.done === 'lost' && /^finished with 3 — a shoot-out decides the game/.test(r.txt), r && [r.done, r.txt]);
  S.cur.liveTeamBox = [{ teamId: 1, statValues: [{ label: 'sog', value: 27 }] }, { teamId: 2, statValues: [{ label: 'sog', value: 33 }] }];
  const tsog = S.trackPick(tp('TOR Shots on Goal', 'Over 35.5', 'TOR', 'shots on goal'), false, nhlRec, g, []), bsog = S.trackPick(tp('BOS Shots on Goal', 'Under 30.5', 'BOS', 'shots on goal'), false, nhlRec, g, []);
  check('F9 NHL SO: a team number is final too — TOR shots on goal 33: Over 35.5 lost, BOS\'s 27 Under 30.5 won, with the shoot-out\'s words (no "needs 3 more")', tsog && tsog.done === 'lost' && / — a shoot-out decides the game$/.test(tsog.txt) && bsog && bsog.done === 'won' && / — a shoot-out decides the game$/.test(bsog.txt), [tsog && tsog.txt, bsog && bsog.txt]);
  const tot = S.trackPick(tp('Total Goals', 'Over 6.5', 'game'), false, nhlRec, g, []);
  check('F11 NHL SO: the game total says "one goal to its winner" (Real adds the shoot-out\'s goal), never "one more goal decides it"', tot && /level — a shoot-out decides it: one goal to its winner, 7 in all/.test(tot.txt) && !/one more goal decides it/.test(tot.txt), tot && tot.txt);
  const [ge, pe] = nhlStates['End 3rd']; set(S, ge, pe);
  const te = S.trackPick(tp('Total Goals', 'Over 6.5', 'game'), false, nhlRec, ge, []);
  check('F11 NHL End 3rd: "level — overtime next: one more goal decides it"', te && /level — overtime next: one more goal decides it, 7 in all/.test(te.txt), te && te.txt);
  check('F10: fmtSigned never writes "−0.0" (a float a hair under 0 is +0.0 — 1.63.5: one decimal)', S.fmtSigned(-1e-17) === '+0.0' && S.fmtSigned(-0.04) === '+0.0' && S.fmtSigned(-0.4) === '−0.4' && S.fmtSigned(1.26) === '+1.3');
  set(S, g, per);
  for (const team of ['TOR', 'BOS']) {
    const ml = S.trackPick(tp('Moneyline', team, team), false, nhlRec, g, []);
    const h = ml?.nums ? S.liveNumsHtml(ml.nums) : '';
    check(`F10 NHL SO: the ${team} moneyline's margin line never shows "−0.000"`, !/−0\.0\b/.test(h), h.replace(/<[^>]+>/g, ''));
  }
}
{ // F8: the pulled goalie comes in over PULL_RAMP — no cliff at PULL_SECS
  const per = [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 0, 1]];
  const U = (m, s) => { const g = G('nhl', 2, 3, 3, '3rd', m, s); set(S, g, per); return S.trackPick(tp('Total Goals', 'Under 5.5', 'game'), false, nhlRec, g, []); };
  const a = U(2, 31), b = U(2, 30), c = U(9, 59), d = U(10, 1); // (1.65.0 (e): the walk's far edge is 10:00 — 1.29's was 4:30)
  check('F8: down 1 — Under 5.5 at 2:31 and 2:30 within half a point (was a 15-point cliff at 2:30)', a && b && Math.abs(a.p - b.p) < 0.005, [pct(a), pct(b)]);
  if (OLD) { const g = G('nhl', 2, 3, 3, '3rd', 9, 59), g1 = G('nhl', 2, 3, 3, '3rd', 10, 1); set(OLD, g, per); const c0 = OLD.trackPick(tp('Total Goals', 'Under 5.5', 'game'), false, nhlRec, g, []); set(OLD, g1, per); const d0 = OLD.trackPick(tp('Total Goals', 'Under 5.5', 'game'), false, nhlRec, g1, []);
    // (1.70.1 (n): the state walk prices both — the pull still to come in it —, a hair apart; only 9:59 is in 1.29's window, flagged en, so
    //  the drift trigger prices 10:01 — and 24:01, the 2nd period's 4:01 — by the card's own price, never one no card shows)
    const g2 = G('nhl', 2, 3, 2, '2nd', 4, 1); const per2 = [['1st', 1, 1], ['2nd', 1, 2]]; set(S, g2, per2); const e1 = S.trackPick(tp('Total Goals', 'Under 5.5', 'game'), false, nhlRec, g2, []);
    check('F8: … 9:59 and 10:01 within half a point of each other, both walked; 9:59 flagged en (1.29\'s window), 10:01 and 24:01 not (1.70.1 (n))', c && d && Math.abs(c.p - d.p) < 0.005 && !!c.en && !d.en && c0 && d0 && e1 && !e1.en, [pct(c0), pct(c), c && c.en, pct(d0), pct(d), d && d.en, pct(e1)]); }
  const prices = []; for (let s = 600; s >= 150; s -= 10) { const u = U(Math.floor(s / 60), s % 60); prices.push(u.p); }
  check('F8: … and from 10:00 down to 2:30 the Under moves by under 2 points in any 10 seconds and only ever up (no cliff anywhere — 1.65.0 (e): the walk from 10:00; the clock\'s own last minutes steepen it, a 1.6-point step at 2:30)', prices.every((p, i) => !i || (p - prices[i - 1] < 0.02 && p >= prices[i - 1] - 1e-9)), prices.map(p => Math.round(p * 1000) / 10).join(' '));
}

// ─────────────────────────────── 7. the grid: every other state as 1.28 priced it ───────────────────────────────
if (!OLD) noHistory(check, 'a932a06', `grid: every other state as 1.28 priced it (${why})`);
else {
  const sig = r => (r == null ? 'null' : JSON.stringify({ p: r.p, txt: r.txt, done: r.done || null, share: r.share, nums: r.nums ? (({ tp, tot, bk, oth, ...o }) => o)(r.nums) : null, capped: r.capped || null })); // (1.29.1's tp — a part-of-game moneyline whose level end pushes — is the gauge card's display flag, no price; 1.35's tot and bk are the time left's colour and the band's memory, no price; 1.69.0 (k1)'s oth is a margin's other side, for its words — no price)
  const baseSig = B => { if (!B) return 'null'; const o = { ...B }; delete o.so; delete o.en; delete o.enD; delete o.pp; delete o.ppD; delete o.nhw; return JSON.stringify(o); }; // (1.65.0 (e): pp, ppD, nhw — the power play and the walk's inputs, none without Real's notice)
  const partSig = P => (P ? JSON.stringify({ fin: P.fin, legend: clk169(n135(P.legend)).replace(/>Live: now/, '>Live — now').replace(/>Final: /, '>Final — ') /* (1.96.0: no long dash) */.replace(/now › on track for/g, 'now › projected').replace(/ · <span class="g-a">green<\/span> above the reading, <span class="g-f">red<\/span> below/g, '') /* (1.70.10 c: c15 — the live legend says its colours, "· green above the reading, red below"; taken off before the older builds' legends are compared, every other word and number as before) */, parts: (P.__parts || []).map(x => (x && x.state === 'next' && x.proj ? { ...x, proj: undefined } : x)) /* (1.84.61: a part to come carries its share of the Final's rest, for its cell alone) */ }) : 'null');
  const PICKS = {
    nhl: [tp('Moneyline', 'TOR', 'TOR'), tp('Moneyline', 'BOS', 'BOS'), tp('Puck Line', 'TOR -1.5', 'TOR'), tp('Puck Line', 'BOS +1.5', 'BOS'), tp('Puck Line', 'TOR +1.5', 'TOR'), tp('Puck Line', 'BOS -0.5', 'BOS'),
      tp('Total Goals', 'Over 5.5', 'game'), tp('Total Goals', 'Under 5.5', 'game'), tp('Total Goals', 'Over 6.5', 'game'), tp('TOR Team Total', 'Over 2.5', 'TOR'), tp('BOS Team Total', 'Under 2.5', 'BOS'), tp('TOR Team Total', 'Over 3.5', 'TOR'),
      tp('3rd Period Total Goals', 'Over 1.5', 'game'), tp('Regulation Result (3-way)', 'Draw', 'game'), tp('Regulation Result (3-way)', 'TOR', 'TOR'), tp('Game decided by 1 goal', 'Yes', 'game', 'other'), tp('Overtime', 'No', 'game'),
      tp('Total Goals (Regulation)', 'Over 5.5', 'game'), tp('Double Chance', 'TOR or Draw', 'TOR')],
    nba: [tp('Moneyline', 'CLE', 'CLE'), tp('Spread', 'IND +3.5', 'IND'), tp('Spread', 'CLE -3.5', 'CLE'), tp('Total Points', 'Over 210.5', 'game'), tp('Total Points', 'Under 214.5', 'game'), tp('CLE Team Total', 'Over 106.5', 'CLE'),
      tp('1st Half Total', 'Over 104.5', 'game'), tp('4th Quarter Spread', 'CLE -1.5', 'CLE'), tp('Game decided by 5 or fewer', 'Yes', 'game', 'other'), tp('Overtime', 'Yes', 'game'), tp('Winning Margin', 'CLE by 6+', 'CLE', 'other')],
    nfl: [tp('Moneyline', 'BUF', 'BUF'), tp('Spread', 'KC +2.5', 'KC'), tp('Total Points', 'Over 44.5', 'game'), tp('BUF Team Total', 'Under 23.5', 'BUF'), tp('2nd Half Total', 'Over 20.5', 'game'), tp('Game decided by 3 or fewer', 'Yes', 'game', 'other')],
    mlb: [tp('Moneyline', 'NYY', 'NYY'), tp('Run Line', 'BOS +1.5', 'BOS'), tp('Run Line', 'NYY -1.5', 'NYY'), tp('Total Runs', 'Over 8.5', 'game'), tp('Total Runs', 'Under 9.5', 'game'), tp('NYY Team Total', 'Over 4.5', 'NYY'),
      tp('First 5 Innings Moneyline', 'NYY', 'NYY'), tp('Extra innings', 'No', 'game')],
    ncaabb: [tp('Moneyline', 'UF', 'UF'), tp('Run Line', 'LSU +1.5', 'LSU'), tp('Total Runs', 'Over 11.5', 'game'), tp('UF Team Total', 'Under 6.5', 'UF'), tp('Game decided by 2 or fewer', 'Yes', 'game', 'other')],
    soccer: [tp('Match Result', 'TOT', 'TOT'), tp('Match Result', 'Draw', 'game'), tp('Total Goals', 'Over 2.5', 'game'), tp('Total Goals', 'Under 3.5', 'game'), tp('Both Teams to Score', 'Yes', 'game'), tp('Asian Handicap', 'FUL +0.5', 'FUL'),
      tp('TOT Team Total', 'Over 0.5', 'TOT'), tp('2nd Half Total Goals', 'Over 0.5', 'game'), tp('Double Chance', 'FUL or Draw', 'FUL'), tp('Draw No Bet', 'TOT', 'TOT')],
  };
  const READS = {
    nhl: [nhlRec, { ...REC('nhl', { away: 2.9, home: 3.1 }, [{ period: 'P1', away: 1, home: 1 }, { period: 'P2', away: 1, home: 1 }, { period: 'P3', away: 0.9, home: 1.1 }]) }],
    nba: [REC('nba', { away: 104, home: 109 }, [{ period: 'H1', away: 52, home: 55 }, { period: 'Q3', away: 26, home: 27 }, { period: 'Q4', away: 26, home: 27 }]),
      REC('nba', { away: 104, home: 109 }, [{ period: 'H1', away: 52, home: 55 }], { away: 50, home: 48, period: '2nd', pnum: 2, clock: '6:00' }, +S.fracLeftRaw(G('nba', 50, 48, 2, '2nd', 6, 0), 'nba').toFixed(4))],
    nfl: [REC('nfl', { away: 21, home: 24 }, [{ period: 'H1', away: 10, home: 13 }, { period: 'H2', away: 11, home: 11 }])],
    mlb: [REC('mlb', { away: 4.6, home: 4.2 }, [{ period: 'F5', away: 2.5, home: 2.3 }]), mlbRec],
    ncaabb: [REC('ncaabb', { away: 6.1, home: 5.4 }, [])],
    soccer: [REC('soccer', { away: 1.1, home: 1.6 }, [{ period: 'H1', away: 0.5, home: 0.7 }, { period: 'H2', away: 0.6, home: 0.9 }])],
  };
  const STATES = {
    nhl: [[G('nhl', 0, 0, 1, '1st', 12, 0), [['1st', 0, 0]]], [G('nhl', 1, 2, 2, '2nd', 5, 0), [['1st', 1, 1], ['2nd', 0, 1]]], [G('nhl', 2, 2, 3, '3rd', 10, 0), per3.map(r => [r[0], r[1], r[2] - (r[0] === '3rd' ? 1 : 0)])],
      [G('nhl', 2, 3, 3, '3rd', 5, 0), [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 0, 1]]], [G('nhl', 2, 3, 3, '3rd', 4, 40), [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 0, 1]]], [G('nhl', 1, 3, 3, '3rd', 6, 10), [['1st', 0, 1], ['2nd', 1, 1], ['3rd', 0, 1]]],
      [G('nhl', 1, 5, 3, '3rd', 1, 0), [['1st', 0, 2], ['2nd', 1, 2], ['3rd', 0, 1]]], [G('nhl', 3, 3, 3, '3rd', 1, 0), per3], [G('nhl', 2, 3, 3, 'End 3rd', 0, 0), [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 0, 1]]]],
    nba: [[G('nba', 50, 48, 2, '2nd', 6, 0), [['1st', 26, 25], ['2nd', 24, 23]]], [G('nba', 82, 80, 3, '3rd', 1, 10), [['1st', 26, 25], ['2nd', 28, 27], ['3rd', 28, 28]]], [G('nba', 100, 98, 4, '4th', 2, 0), [['1st', 26, 25], ['2nd', 28, 27], ['3rd', 28, 28], ['4th', 18, 18]]],
      [G('nba', 100, 100, 4, 'End 4th', 0, 0), [['1st', 26, 25], ['2nd', 28, 27], ['3rd', 28, 28], ['4th', 18, 20]]], [G('nba', 104, 102, 5, 'OT', 3, 0), [['1st', 26, 25], ['2nd', 28, 27], ['3rd', 28, 28], ['4th', 18, 20], ['OT', 4, 2]]]],
    nfl: [[G('nfl', 14, 10, 3, '3rd', 7, 0), [['1st', 7, 3], ['2nd', 0, 7], ['3rd', 7, 0]]], [G('nfl', 21, 21, 4, '4th', 0, 40), [['1st', 7, 3], ['2nd', 0, 7], ['3rd', 7, 0], ['4th', 7, 11]]], [G('nfl', 24, 24, 5, 'OT', 8, 0), [['1st', 7, 3], ['2nd', 0, 7], ['3rd', 7, 0], ['4th', 10, 14], ['OT', 0, 0]]]],
    mlb: [[G('mlb', 1, 0, 3, 'Top 3rd', null, null), [['1', 1, 0], ['2', 0, 0], ['3', 0, null]]], [G('mlb', 3, 2, 5, 'Bot 5th', null, null), [['1', 1, 0], ['2', 0, 1], ['3', 2, 0], ['4', 0, 1], ['5', 0, 0]]],
      [G('mlb', 4, 4, 7, 'Top 7th', null, null), [['1', 1, 0], ['2', 0, 1], ['3', 2, 0], ['4', 0, 1], ['5', 0, 0], ['6', 1, 2], ['7', 0, null]]], [G('mlb', 5, 3, 9, 'Top 9th', null, null), inn(8).concat([['9', 0, null]])],
      [G('mlb', 3, 4, 9, 'Bot 9th', null, null), inn(9)], [G('mlb', 6, 3, 8, 'Bot 8th', null, null), inn(8)]],
    ncaabb: [[G('ncaabb', 2, 1, 4, 'Top 4th', null, null), [['1', 2, 1]]], [G('ncaabb', 5, 7, 9, 'Top 9th', null, null), [['1', 5, 7]]], [G('ncaabb', 4, 4, 8, 'Bot 8th', null, null), [['1', 4, 4]]]],
    soccer: [[G('soccer', 0, 0, 1, '1st Half', 20, 0), [['1st Half', 0, 0]]], [G('soccer', 1, 0, 2, '2nd Half', 66, 0), [['1st Half', 1, 0], ['2nd Half', 0, 0]]], [G('soccer', 1, 1, 2, '2nd Half', 88, 0), [['1st Half', 1, 0], ['2nd Half', 0, 1]]]],
  };
  // a few more in MLB's play-offs (1.29 review: their "decided by" is now walk-off-aware too — onTie for every baseball game — so a baseball
  // margin question is compared below by its words and its direction, not its exact price)
  STATES.mlbpost = STATES.mlb.map(([g, p]) => [{ ...g, seasonType: 'post' }, p]); PICKS.mlbpost = [...PICKS.mlb, tp('Game decided by 1 run', 'Yes', 'game', 'other'), tp('Winning Margin', 'NYY by 2+', 'NYY', 'other')]; READS.mlbpost = READS.mlb;
  const PRD_ON = /const PRD_LG = /.test(require('fs').readFileSync(process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); let nPrd = 0; const prdBad = []; // (1.70.12 (p))
  const Q4REG = /const q4Reg = /.test(require('fs').readFileSync(process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); let nQ4 = 0; const q4Bad = []; // (1.79.0: a 4th quarter without overtime — this build's own rule)
  let n = 0, diff = [], nBb = 0, nLvl = 0, nSoc = 0, nOt = 0, nFin = 0, nWalk = 0, nXi = 0, nSt = 0, nPl = 0, nO3 = 0, nO3c = 0, nMb = 0; const bbMoved = [], socBad = [], otBad = [], walkBad = [], xiBad = [], stBad = [], o3Bad = [], mbBad = [];
  for (const sp of Object.keys(STATES)) for (const rec of READS[sp]) for (const [g, per] of STATES[sp]) {
    const sport = g.sport;
    for (const X of [S, OLD]) set(X, g, per);
    // (1.63.1: soccer's last minutes count the added time still to come — socLeft —: more time left there, by design; checked on its own)
    if (sport === 'soccer' && +g.period === 2 && (+g.timeRemainingMinutes || 0) > 80) { const f1 = S.liveBase(rec, g)?.fNow, f0 = OLD.liveBase(rec, g)?.fNow; nSoc++; if (!(f1 > f0)) socBad.push(`${g.timeRemainingMinutes}': ${f0} → ${f1}`); continue; }
    // (1.65.0 (e): a one- or two-goal 3rd period's last 10 minutes — the pull walked over the margin (checked in v165e_unit.js): those states
    //  are priced anew by design; here only that they are lifted, and that nothing outside them moved)
    if (sport === 'nhl' && +g.period === 3 && !/^end/i.test(g.periodName) && [1, 2].includes(Math.abs(g.awayTeamScore - g.homeTeamScore)) && (+g.timeRemainingMinutes || 0) * 60 + (+g.timeRemainingSeconds || 0) < 600) { const B1 = S.liveBase(rec, g); nWalk++; if (!(B1 && B1.en)) walkBad.push(`${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} ${g.timeRemainingMinutes}:${g.timeRemainingSeconds}`); continue; }
    // (1.70.1 (n): the NHL's regulation is priced anew by the state walk (nhlWalkS — the game's state, the season's shape, the pull in
    //  it), by design (tests/v170n_unit.js and its evaluation on two seasons' final scoreboards); there only what the score settles is
    //  compared — scoreDecided and the tracker's ✓ / ✗ —, and that every such state is walked (ox))
    const Bw = sport === 'nhl' && +g.period <= 3 && !/^end/i.test(g.periodName) ? S.liveBase(rec, g) : null; // (a state before an in-game reading's own moment isn't walked: compared below as before)
    if (Bw && Bw.k > 0) {
      nSt++; if (!Bw.ox) stBad.push(`not walked: ${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore}`);
      for (const t of PICKS[sp]) { const R1 = S.trackPick(t, false, rec, g, []), R0 = OLD.trackPick(t, false, rec, g, []), d1 = S.scoreDecided(t, t.pick, g, rec.names, sport), d0 = OLD.scoreDecided(t, t.pick, g, rec.names, sport); n++; if (d1 !== d0 || (R1 && R1.done) !== (R0 && R0.done)) stBad.push(`${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} ${t.market} ${t.pick}: ${R0 && R0.done} / ${d0} ≠ ${R1 && R1.done} / ${d1}`); }
      continue;
    }
    // (1.70.0 (a) / 1.70.1: basketball where the foul game's table or the late game's shape moved liveBase's rest — the last 4:00 of
    //  regulation, overtime (cs.fg), the shaped leagues' rest (hs) — is priced anew by design (tests/v170a_unit.js); only those states are
    //  compared here as the drift trigger prices them, without it (noEn), and their Projections tab not at all)
    const B0x = /^(nba|wnba|ncaam|ncaaw)$/.test(sport) ? S.liveBase(rec, g) : null, fgN = !!(B0x && (B0x.hs || (B0x.cs && B0x.cs.fg)));
    const nE = fgN ? { noEn: true } : undefined;
    // (1.70.3 (A): basketball level at "End 4th" and in an overtime is priced anew by design — the overtime as measured offline on ESPN's
    //  public finals (OT_HOOPS: its points, its margin's and its total's spread; OT_LVL: its own level end; the tip's foul game at "End
    //  4th" — NBA "+3.5" at "End 4th" level 81.7% → 72.1%, where 288 such games held 68.6%), checked in tests/v1703a_unit.js. Here only
    //  what the score settles there — scoreDecided and the tracker's ✓ / ✗ —, as the NHL's walked states above)
    if (B0x && (B0x.otNext || B0x.inOT)) {
      nO3++;
      for (const t of PICKS[sp]) { const R1 = S.trackPick(t, false, rec, g, []), R0 = OLD.trackPick(t, false, rec, g, []), d1 = S.scoreDecided(t, t.pick, g, rec.names, sport), d0 = OLD.scoreDecided(t, t.pick, g, rec.names, sport);
        // (1.79.0 — the owner: "Exclude OT for 4Q lines (keep OT included for 2H)": at "End 4th" level and in an overtime a 4th-quarter line is
        //  over — settled on regulation's 4th quarter, by design (tests/v1790ap_unit.js) —, where 1.28 and 1.70.2 still priced it open)
        if (Q4REG && /\b4th[\s-]+quarter\b/i.test(`${t.market} ${t.pick}`)) { nQ4++; if (!(R1 && R1.done)) q4Bad.push(`${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} ${t.market} ${t.pick}: open (${R1 && R1.txt})`); continue; }
        n++; if (d1 !== d0 || (R1 && R1.done) !== (R0 && R0.done)) o3Bad.push(`${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} ${t.market} ${t.pick}: ${R0 && R0.done} / ${d0} ≠ ${R1 && R1.done} / ${d1}`);
        // (1.70.3 (A), its review, finding 7: everything else there as 1.70.2's — its words (the note "· overtime if it ends level" aside,
        //  1.70.1's own words), the numbers, the settled marks and the Projections tab below —, all but the price and what the overtime's
        //  measured figures move by design: the points still to come (OT_HOOPS's r — "expected ~N more", nums.more) and the spread (s))
        if (!V2) continue; set(V2, g, per);
        const R2 = V2.trackPick(t, false, rec, g, []), d2 = V2.scoreDecided(t, t.pick, g, rec.names, sport), q = x => { if (x == null) return 'null'; const a = JSON.parse(sig(x)); a.p = 'p'; a.txt = String(a.txt).replace(/ · overtime if it ends level$/, '').replace(/\(expected ~[\d.]+ more\)/, '(expected ~N more)'); if (a.nums) { if (a.nums.more != null) a.nums.more = 'more'; if (a.nums.spread && a.nums.spread.s != null) a.nums.spread.s = 's'; } return JSON.stringify(a); }, s1 = q(R1), s2 = q(R2);
        nO3c++; if (s1 !== s2 || d1 !== d2) o3Bad.push(`vs 1.70.2: ${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} ${t.market} ${t.pick}: ${s2} / ${d2} ≠ ${s1} / ${d1}`); }
      if (V2) { set(V2, g, per); const P1 = S.projLive(rec, rec.pred), P2 = V2.projLive(rec); for (const P of [P1, P2]) if (P) P.__parts = (rec.pred.period_points || []).map(row => P.part(row));
        const pq = P => (P ? partSig({ ...P, fin: P.fin && { ...P.fin, more: 'more' } }) : 'null'); nO3c++; if (pq(P1) !== pq(P2)) o3Bad.push(`vs 1.70.2: ${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} projLive: ${pq(P2)} ≠ ${pq(P1)}`); }
      continue;
    }
    const b1 = baseSig(S.liveBase(rec, g, nE)), b0 = baseSig(OLD.liveBase(rec, g));
    n++; if (b1 !== b0) diff.push(`${sp} ${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} liveBase: ${b0} ≠ ${b1}`);
    for (const t of PICKS[sp]) {
      const R1 = S.trackPick(t, false, rec, g, [], nE), R0 = OLD.trackPick(t, false, rec, g, []), r1 = sig(R1), r0 = sig(R0);
      const d1 = S.scoreDecided(t, t.pick, g, rec.names, sport), d0 = OLD.scoreDecided(t, t.pick, g, rec.names, sport);
      if (/^(mlb|ncaabb)$/.test(sport) && /decided by/i.test(t.market) && r1 !== r0) { // (a level end is now played on by the walk-off's rule: "or fewer" only ever likelier)
        const a1 = JSON.parse(r1), a0 = JSON.parse(r0); nBb++;
        if (!(a1.txt === a0.txt && a1.done === a0.done && a1.p >= a0.p - 1e-12 && a1.p - a0.p < 0.1 && d1 === d0)) bbMoved.push(`${sp} ${g.periodName} ${t.market}: ${a0.p} → ${a1.p}`);
        continue;
      }
      // (1.70.12 (p): a basketball half's or quarter's line is priced with its measured spread — PRD's ratio on the tracker's own part
      //  spread (prdRatio) — by design, checked in tests/v17012p_unit.js: here its price and its spread alone move; its words, its numbers
      //  and what the score settles are 1.28's)
      if (PRD_ON && /^(nba|wnba|ncaam|ncaaw)$/.test(sport) && /\b(1st|2nd|3rd|4th)[\s-]+(half|quarter)\b/i.test(`${t.market} ${t.pick}`) && r1 !== r0) {
        const a1 = JSON.parse(r1), a0 = JSON.parse(r0), mk = a => { a.p = 'p'; if (a.capped != null) a.capped = 'c'; if (a.nums && a.nums.spread) a.nums.spread = 's'; return JSON.stringify(a); };
        if (mk(a1) === mk(a0) && d1 === d0) { nPrd++; continue; } // (anything else is the rest of the grid's to judge, below)
      }
      // (1.70.3 (A): basketball's "decided by N or fewer" — a level end goes on to an overtime whose margin is now the measured one
      //  (otSd: NBA 5.41 from the tip, 1.28's 3.87): its price alone moves, by under 3 points; its words, ✓ / ✗ and the rest as 1.28's)
      if (/^(nba|wnba|ncaam|ncaaw)$/.test(sport) && /decided by/i.test(t.market) && r1 !== r0) {
        const a1 = JSON.parse(r1), a0 = JSON.parse(r0), p1 = a1.p; nMb++; a1.p = a0.p;
        if (!(JSON.stringify(a1) === JSON.stringify(a0) && d1 === d0 && Math.abs(p1 - a0.p) < 0.03)) mbBad.push(`${sp} ${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} ${t.market} ${t.pick}: ${r0} ≠ ${r1}`);
        continue;
      }
      // (1.68.0 (h) review: "Extra innings" in the 9th by its halves — Real's words (xiLeft), the walk-off's rule at each side's half-inning
      //  rate (xiGame) — priced anew by design, checked in tests/v168h_unit.js R1. Here: its top open, in words naming the half ("2 apart ·
      //  top of the 9th", was "with ~0.5 innings left"), flagged xo for the drift trigger; the home side ahead at "Bot 9th": settled — no extra innings)
      if (/^(mlb|ncaabb)$/.test(sport) && /^extra innings$/i.test(t.market) && +g.period === 9 && r1 !== r0) {
        const a1 = JSON.parse(r1), a0 = JSON.parse(r0), no = /^no$/i.test(t.pick), half = (/^(top|bot)\b/i.exec(g.periodName) || [])[1]; nXi++;
        const ok = d1 === d0 && (/^top$/i.test(half || '') ? a1.p > 0 && a1.p < 1 && a1.done === a0.done && a1.share === a0.share && a1.txt === String(a0.txt).replace(/ with ~0\.5 innings left$/, ' · top of the 9th') && a1.txt !== a0.txt && R1.xo === true
          : /^bot$/i.test(half || '') && g.homeTeamScore > g.awayTeamScore ? a1.p === (no ? 1 : 0) && a1.done === (no ? 'won' : 'lost') && a1.txt === 'no extra innings' : false);
        if (!ok) xiBad.push(`${sp} ${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} ${t.market} ${t.pick}: ${r0} ≠ ${r1}`);
        continue;
      }
      // (1.29 final review: a whole-game line on the score, level in regulation late in a sport whose level end goes on, has no calm band
      //  where the band drawn from regulation's rest misses the final number — lvlNoBand; everything else on it exactly as 1.28's. Round 2:
      //  only in the last 3 minutes of regulation — earlier the band holds the final as it says)
      let r1c = r1, r0c = r0;
      if (r1 !== r0 && /^(nhl|nba|nfl)$/.test(sport) && g.awayTeamScore === g.homeTeamScore && !/^end/i.test(g.periodName) && +g.period === ({ nhl: 3, nba: 4, nfl: 4 })[sport] && (+g.timeRemainingMinutes || 0) * 60 + (+g.timeRemainingSeconds || 0) <= 180) {
        const a1 = JSON.parse(r1), a0 = JSON.parse(r0);
        if (a1.nums && a1.nums.spread === null && a0.nums && a0.nums.spread) { nLvl++; a1.nums.spread = a0.nums.spread = 'lvl'; r1c = JSON.stringify(a1); r0c = JSON.stringify(a0); }
      }
      // (1.63.1: a whole-game total, team total or written line in the last quarter of regulation prices the overtime a level end brings — otMix:
      //  its price only, the words plus "overtime if it ends level" where it moved it, flagged xo; checked on its own)
      if (r1c !== r0c && d1 === d0) { const a1 = JSON.parse(r1c), a0 = JSON.parse(r0c); if (R1 && R1.xo && !(R0 && R0.xo)) { nOt++; const t1 = String(a1.txt).replace(/ · overtime if it ends level$/, ''); const p1 = a1.p; a1.p = a0.p; a1.txt = t1; if (JSON.stringify(a1) !== JSON.stringify(a0) || !(p1 >= 0 && p1 <= 1)) otBad.push(`${sp} ${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} ${t.market} ${t.pick}`); continue; } }
      // (1.63.1, the real game watched: a line the score has passed when the game or its part is over says "finished with N, past L", never "N so far")
      if (r1c !== r0c && d1 === d0) { const a1 = JSON.parse(r1c), a0 = JSON.parse(r0c); if (/^(?:[^:]+: )?finished with /.test(String(a1.txt)) && / so far, past /.test(String(a0.txt))) { a1.txt = String(a1.txt).replace(/finished with (\d+(?: [^,]+)?), past/, '$1 so far, past'); r1c = JSON.stringify(a1); r0c = JSON.stringify(a0); nFin++; } }
      n++; if (r1c !== r0c || d1 !== d0) diff.push(`${sp} ${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} ${t.market} ${t.pick}: ${r0} / ${d0} ≠ ${r1} / ${d1}`);
    }
    if (sport !== 'soccer') { // (the soccer tab's part being played follows the Final's rest by design — checked above; 1.70.1 (n): the NHL's regulation, walked, left out above; 1.70.1: basketball's rest the foul game or the shape moved — the tab compared as the drift trigger prices it, noEn: projLive's own liveBase options)
      const P1 = S.projLive(rec, rec.pred, { ...nE, noNote: true }) /* (1.84.61: the parts shared out from the Final — tests/v236_one_number_unit.js; noNote: as Claude is told of them, by the older rule) */, P0 = OLD.projLive(rec); if (fgN) nPl++;
      for (const [P, X] of [[P1, S], [P0, OLD]]) if (P) P.__parts = (rec.pred.period_points || []).map(row => P.part(row));
      n++; if (partSig(P1) !== partSig(P0)) diff.push(`${sp} ${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} projLive: ${partSig(P0)} ≠ ${partSig(P1)}`);
    }
  }
  if (PRD_ON) check(`grid: basketball's half and quarter lines (${nPrd}, 1.70.12 (p)) moved in their price and spread alone — the measured part spread`, nPrd > 0, nPrd);
  check(`grid: soccer's last minutes (1.63.1) have more time left than 1.28 gave them — the added time still to come (${nSoc} compared)`, nSoc > 0 && !socBad.length, socBad.join(' | '));
  check(`grid: the lines a level end now sends to overtime late in regulation (${nOt}, 1.63.1) moved in their price and its note alone`, nOt > 0 && !otBad.length, otBad.slice(0, 6).join(' | '));
  check(`grid: baseball "decided by N or fewer" not yet level from the 9th (${nBb} moved): the same words, only its level-end share redone by the walk-off — likelier, by under 10 points`, bbMoved.length === 0 && nBb > 0, bbMoved.join(' | '));
  check(`grid: the one- or two-goal 3rd periods inside 10:00 (${nWalk}, 1.65.0 (e)) are all walked — the pull's lift on`, nWalk >= 4 && !walkBad.length, walkBad.join(' | '));
  check(`grid: the NHL's other regulation states (${nSt}, 1.70.1 (n)) are all priced by the state walk, and what the score settles there is 1.28's`, nSt >= 4 && !stBad.length, stBad.slice(0, 6).join(' | '));
  check(`grid: baseball's "Extra innings" in the 9th (${nXi}, 1.68.0 (h) review): its top open in words naming the half, the home side ahead at "Bot 9th" settled — no extra innings`, nXi >= 4 && !xiBad.length, xiBad.slice(0, 4).join(' | '));
  if (Q4REG) check(`grid: (1.79.0) a 4th-quarter line at "End 4th" level and in an overtime (${nQ4}) is settled on regulation's 4th quarter`, nQ4 >= 2 && !q4Bad.length, q4Bad.slice(0, 4).join(' | '));
  check(`grid: basketball level at "End 4th" and in an overtime (${nO3}, 1.70.3 (A)) priced anew — what the score settles there 1.28's, and everything but the price, the note's words and the overtime's measured points and spread 1.70.2's (${nO3c} compared; its review, finding 7)`, nO3 >= 2 && nO3c >= 20 && !o3Bad.length, o3Bad.slice(0, 6).join(' | '));
  if (!V2) noHistory(check, '5d23c56', 'grid: basketball\'s overtime states against 1.70.2');
  check(`grid: basketball's "decided by N or fewer" (${nMb} moved, 1.70.3 (A)): only its price, by under 3 points — the overtime's measured margin`, nMb >= 1 && !mbBad.length, mbBad.slice(0, 6).join(' | '));
  check(`grid: basketball's states the foul game or the late shape moves still have their Projections tab compared, as the drift trigger prices it (${nPl}, round 5 of 1.70.1; 1.70.3 (A): the overtime's state, 104-102, is left out above with "End 4th" level — priced anew —, so two readings' late 4th remain)`, nPl >= 2, nPl);
  check(`grid: ${n} prices, words, numbers, scoreDecided and Projections-tab rows outside the states this unit changed — identical to 1.28's`, diff.length === 0, diff.slice(0, process.env.ALLDIFF ? 999 : 6).join(' | ') || `${n} compared`);
  check(`grid: ${nLvl} lines level late in regulation (NFL 21-21 with 0:40 — the NHL's 3-3 with 1:00 left is the state walk's since 1.70.1 (n)) lost only their calm band — the rest as 1.28's`, nLvl >= 4, nLvl);
  // and the states it did change differ (the grid would be blind otherwise)
  const g = G('nhl', 3, 3, 4, 'OT', 3, 30); for (const X of [S, OLD]) set(X, g, [...per3, ['OT', 0, 0]]);
  const ch = sig(S.trackPick(tp('Puck Line', 'TOR -1.5', 'TOR'), false, nhlRec, g, [])) !== sig(OLD.trackPick(tp('Puck Line', 'TOR -1.5', 'TOR'), false, nhlRec, g, []));
  check('grid: the comparison sees a changed state as changed (NHL OT puck line)', ch);
}

done();
