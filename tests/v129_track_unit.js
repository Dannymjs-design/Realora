// 1.29 — the tracker in the states it priced plainly wrong (unit "track"): the NHL level in overtime (puck lines settled, team totals as
// "goes to N if it wins", the shoot-out's words, the Projections tab's Final), hockey's pulled goalie, baseball's extra innings and a game
// level from the 9th on, the soccer Projections tab's part being played — and a before / after grid: every other state priced exactly as
// 1.28's script priced it (p, words, numbers, scoreDecided, the Projections tab), compared with that script itself when git has it.
//   node tests/v129_track_unit.js
const path = require('path'), { execSync } = require('child_process');
const { load, check, done } = require('./_script');

const NAMES = ['trackPick', 'liveBase', 'fracLeftRaw', 'scoreDecided', 'pickState', 'projLive', 'cur', 'bandOf', 'bandTxt', 'xiLeft', 'xiPlayOn', 'xiRuns', 'extBase',
  'PULL_SECS', 'PULL_SHARE', 'EN_RATE', 'X_RATE', 'XI_RUNS_MLB', 'endState', 'liveNumsHtml'];
const S = load(NAMES, {});
let OLD = null, why = '';
try { // the script this unit started from (1.28 + wave 1) — the grid's "before"
  const src = execSync('git show a932a06:real-predictor.user.js', { cwd: path.join(__dirname, '..'), stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }).toString();
  OLD = load(NAMES.filter(n => ['trackPick', 'liveBase', 'fracLeftRaw', 'scoreDecided', 'pickState', 'projLive', 'cur', 'endState'].includes(n)), {}, { src });
} catch (e) { why = String(e.message || e).split('\n')[0]; }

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
check('the pulled goalie\'s constants: 150 s down 1, 240 s down 2, 85% of it empty, 14 and 6.4 goals a 60', S.PULL_SECS[1] === 150 && S.PULL_SECS[2] === 240 && S.PULL_SHARE === 0.85 && near(S.EN_RATE, 14 / 60) && near(S.X_RATE, 6.4 / 60));
{
  const per = [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 0, 1]];
  for (const [m, s, a, h, lifted] of [[1, 30, 2, 3, true], [0, 45, 2, 3, true], [3, 30, 1, 3, true], [3, 0, 2, 3, false], [4, 30, 1, 3, false], [1, 0, 1, 4, false], [1, 30, 3, 3, false]]) {
    const g = G('nhl', a, h, 3, '3rd', m, s); set(S, g, per);
    const B = S.liveBase(nhlRec, g), tag = `BOS ${a} - TOR ${h}, 3rd ${m}:${String(s).padStart(2, '0')}`;
    const un = S.trackPick(tp('Total Goals', `Under ${a + h + 0.5}`, 'game'), false, nhlRec, g, []);
    check(`pulled goalie ${tag}: ${lifted ? 'empty-net rates' : 'no lift'}${lifted ? ', the line carries en' : ''}`, B && B.en === lifted && !!(un && un.en) === lifted, [B && B.en, un && un.en]);
    if (OLD) {
      set(OLD, g, per); const B0 = OLD.liveBase(nhlRec, g), u0 = OLD.trackPick(tp('Total Goals', `Under ${a + h + 0.5}`, 'game'), false, nhlRec, g, []);
      if (lifted) {
        const sx = B.fNow * B.regMin * 60, pulled = Math.min(sx, S.PULL_SECS[Math.abs(a - h)]) * S.PULL_SHARE, f = pulled / sx, lead = a > h ? 'a' : 'h';
        const wantA = B0.ra * (1 - f) + (lead === 'a' ? S.EN_RATE : S.X_RATE) * pulled / 60, wantH = B0.rh * (1 - f) + (lead === 'h' ? S.EN_RATE : S.X_RATE) * pulled / 60;
        check(`pulled goalie ${tag}: ra' = ra(1 − f) + rate × pulled / 60 — the leader TOR at EN_RATE, BOS at X_RATE`, near(B.ra, wantA, 1e-12) && near(B.rh, wantH, 1e-12) && B.rh > B0.rh && near(B.enD[0], B.ra - B0.ra, 1e-12), [B0.ra, B.ra, B0.rh, B.rh]);
        check(`pulled goalie ${tag}: the Under on the board's total is less sure than 1.28 had it`, un.p < u0.p - 0.05, [pct(u0), pct(un)]);
      } else check(`pulled goalie ${tag}: priced exactly as 1.28`, un && u0 && un.p === u0.p && un.txt === u0.txt, [pct(u0), pct(un)]);
    }
  }
  const g = G('nhl', 2, 3, 3, '3rd', 1, 30); set(S, g, per);
  const un = S.trackPick(tp('Total Goals', 'Under 5.5', 'game'), false, nhlRec, g, []);
  check('pulled goalie (s10): Under 5.5 at 2-3 with 1:30 left no longer 80.7% / "expected ~0.2 more"', un && pct(un) < 75 && !/expected ~0\.2 more/.test(un.txt), [pct(un), un && un.txt]);
  const P = S.projLive(nhlRec);
  if (OLD) { set(OLD, g, per); const P0 = OLD.projLive(nhlRec), B = S.liveBase(nhlRec, g), row = nhlRec.pred.period_points[2], x = P.part(row), x0 = P0.part(row);
    check('pulled goalie: the 3rd period being played takes what the empty net adds to the Final', x && x0 && x.state === 'live' && near(x.more[0], x0.more[0] + B.enD[0], 1e-9) && near(x.more[1], x0.more[1] + B.enD[1], 1e-9), [x0 && x0.more, x && x.more]); }
  const src = require('fs').readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
  check('the live check\'s drift trigger leaves a line priced with the empty net alone (never a fresh reading for it)', /\.filter\(x => x\.st && !x\.st\.done && !x\.st\.en && shownConf\(x\.t\) - x\.st\.p \* 100 >= SLIP_PTS\)/.test(src));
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
  if (OLD) { set(OLD, g, inn(9)); const m0 = OLD.trackPick(tp('Moneyline', 'NYY', 'NYY'), false, mlbRec, g, []); check('… the moneyline as 1.28 priced it (the deciding inning is a coin flip either way)', near(ml.p, m0.p, 1e-9), [pct(m0), pct(ml)]); set(S, g, inn(9)); }
  const rl = S.trackPick(tp('Run Line', 'BOS +1.5', 'BOS'), false, mlbRec, g, []), rlm = S.trackPick(tp('Run Line', 'NYY -1.5', 'NYY'), false, mlbRec, g, []);
  check('… the run line plays on: BOS +1.5 and NYY −1.5 add to 1 (a level end no longer counts as BOS\'s)', rl && rlm && near(rl.p + rlm.p, 1, 1e-9) && rl.p < 0.97, [pct(rl), pct(rlm)]);
  const g10 = G('mlb', 3, 3, 10, 'Top 10th', null, null); set(S, g10, inn(9));
  const o85 = S.trackPick(tp('Total Runs', 'Over 8.5', 'game'), false, mlbRec, g10, []);
  check('MLB Top 10th 3-3: "6 so far — level in the 10th", ~3 runs still expected (both halves with their runner, played on)', o85 && /^6 so far — level in the 10th/.test(o85.txt) && o85.nums.more > 2.5 && o85.nums.more < 4.5, [o85 && o85.nums.more, o85 && o85.txt]);
  const C = S.xiPlayOn('mlb', g10, false);
  check('xiPlayOn: the deciding inning\'s margin is never 0 and symmetric; the runs it adds have a mean of 2–4', ![...C.mar.keys()].includes(0) && near([...C.mar].reduce((u, [x, p]) => u + x * p, 0), 0, 1e-9) && C.mean > 2 && C.mean < 4, C.mean);
  // "decided by 1 or fewer" level at the end of the 9th: onTie — MLB's regular season through xiPlayOn's deciding inning (its runner on
  // 2nd), so a level end is no longer a plain inning's margin; the play-offs and college exactly as 1.28 (the grid below)
  const D1 = S.xiPlayOn('mlb', g, false).mar; let hit1 = 0, all1 = 0; for (const [x, q] of D1) { all1 += q; if (Math.abs(x) <= 1) hit1 += q; }
  const ge = G('mlb', 3, 3, 9, 'End 9th', null, null); set(S, ge, inn(9));
  const dec = S.trackPick(tp('Game decided by 1 or fewer', 'Yes', 'game', 'other'), false, mlbRec, ge, []);
  check('"decided by 1 or fewer" level in the 9th: priced (a level end decided by the next extra inning that isn\'t level)', dec && !dec.done && dec.p > 0.2 && dec.p < 0.8 && hit1 / all1 > 0.2 && hit1 / all1 < 0.6, [pct(dec), Math.round(hit1 / all1 * 1000) / 10]);
  if (OLD) { set(OLD, ge, inn(9)); const d0 = OLD.trackPick(tp('Game decided by 1 or fewer', 'Yes', 'game', 'other'), false, mlbRec, ge, []); check('… against 1.28\'s plain inning (no runner on 2nd): one-run innings are rarer with the runner', d0 && dec.p < d0.p, [pct(d0), pct(dec)]); }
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

// ─────────────────────────────── 7. the grid: every other state as 1.28 priced it ───────────────────────────────
if (!OLD) check(`grid: the 1.28 script isn't in this checkout (git show a932a06 — ${why}) — the before / after grid is skipped`, true);
else {
  const sig = r => (r == null ? 'null' : JSON.stringify({ p: r.p, txt: r.txt, done: r.done || null, share: r.share, nums: r.nums || null, capped: r.capped || null }));
  const baseSig = B => { if (!B) return 'null'; const o = { ...B }; delete o.so; delete o.en; delete o.enD; return JSON.stringify(o); };
  const partSig = P => (P ? JSON.stringify({ fin: P.fin, legend: P.legend, parts: P.__parts }) : 'null');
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
      [G('nhl', 2, 3, 3, '3rd', 5, 0), [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 0, 1]]], [G('nhl', 2, 3, 3, '3rd', 3, 0), [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 0, 1]]], [G('nhl', 1, 3, 3, '3rd', 4, 30), [['1st', 0, 1], ['2nd', 1, 1], ['3rd', 0, 1]]],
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
  // a few more in MLB's play-offs, where the 9th's "decided by" (onTie's continuation) is the plain inning as before
  STATES.mlbpost = STATES.mlb.map(([g, p]) => [{ ...g, seasonType: 'post' }, p]); PICKS.mlbpost = [...PICKS.mlb, tp('Game decided by 1 run', 'Yes', 'game', 'other'), tp('Winning Margin', 'NYY by 2+', 'NYY', 'other')]; READS.mlbpost = READS.mlb;
  let n = 0, diff = [];
  for (const sp of Object.keys(STATES)) for (const rec of READS[sp]) for (const [g, per] of STATES[sp]) {
    const sport = g.sport;
    for (const X of [S, OLD]) set(X, g, per);
    const b1 = baseSig(S.liveBase(rec, g)), b0 = baseSig(OLD.liveBase(rec, g));
    n++; if (b1 !== b0) diff.push(`${sp} ${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} liveBase: ${b0} ≠ ${b1}`);
    for (const t of PICKS[sp]) {
      const r1 = sig(S.trackPick(t, false, rec, g, [])), r0 = sig(OLD.trackPick(t, false, rec, g, []));
      const d1 = S.scoreDecided(t, t.pick, g, rec.names, sport), d0 = OLD.scoreDecided(t, t.pick, g, rec.names, sport);
      n++; if (r1 !== r0 || d1 !== d0) diff.push(`${sp} ${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} ${t.market} ${t.pick}: ${r0} / ${d0} ≠ ${r1} / ${d1}`);
    }
    if (sport !== 'soccer') { // (the soccer tab's part being played follows the Final's rest by design — checked above)
      const P1 = S.projLive(rec), P0 = OLD.projLive(rec);
      for (const [P, X] of [[P1, S], [P0, OLD]]) if (P) P.__parts = (rec.pred.period_points || []).map(row => P.part(row));
      n++; if (partSig(P1) !== partSig(P0)) diff.push(`${sp} ${g.periodName} ${g.awayTeamScore}-${g.homeTeamScore} projLive: ${partSig(P0)} ≠ ${partSig(P1)}`);
    }
  }
  check(`grid: ${n} prices, words, numbers, scoreDecided and Projections-tab rows outside the states this unit changed — identical to 1.28's`, diff.length === 0, diff.slice(0, 6).join(' | ') || `${n} compared`);
  // and the states it did change differ (the grid would be blind otherwise)
  const g = G('nhl', 3, 3, 4, 'OT', 3, 30); for (const X of [S, OLD]) set(X, g, [...per3, ['OT', 0, 0]]);
  const ch = sig(S.trackPick(tp('Puck Line', 'TOR -1.5', 'TOR'), false, nhlRec, g, [])) !== sig(OLD.trackPick(tp('Puck Line', 'TOR -1.5', 'TOR'), false, nhlRec, g, []));
  check('grid: the comparison sees a changed state as changed (NHL OT puck line)', ch);
}

done();
