// 1.79.0 (M3) — team stats in the anchored form: a side's banked count + a shrunk rate × the time left, every weight absent as shipped
// (1.70.12 to the last digit wherever the reading has a number); the labelled no-number fallback in place of this game's pace; an injected
// weight's formula, its wider spread and a made count as volume × conversion; soccer's card window from the reading's own cards (the audit's
// defect 6); soccer's count duel from its row's at0 (defect 7); one number for a team stat on the card and the Projections tab; the combos'
// fallback the card's.
//   node tests/v1790m3_unit.js   (RP_FILE=<another copy> runs it against that copy — on 1.70.12 the new behaviours' checks are wrong)
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
require('./_script').always.noRo = 1; // (1.84.60: the score's pull on a hockey side's shots is tests/v235_rest_unit.js's; here a side's count stays the clock's)
const { gitShow, noHistory } = require('./_git');
let SRC = fs.readFileSync(process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = (src, n) => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(src);
const WANT = ['trackPick0', 'trackPick', 'projLive', 'cur', 'view', 'winRest', 'sgpTeamPast', 'TEAM_STATS', 'TEAM_TYPICAL', 'TEAM_USUAL', 'TEAM_FB_K', 'ANCH', 'teamStatAlts', 'teamFb', 'teamUsual', 'nbChance', 'nbQ', 'bandOf', 'poisChance', 'sgpPrep', 'sgpSim', 'sgpVar', 'tagBets', 'fracLeftRaw', 'goalCurve', 'settings', 'supportOf'];
const STORE = { settings: { minConf: 60, totalsHigh: false, learn: true } };
const ANCH_LINE = '    team: {}, // team stats\n';
/** A build with its own ANCH.team (the weights a tuner sets), or the script as it is; null where the copy has no such line. */
const build = (src, team) => { if (team) { if (src.split(ANCH_LINE).length !== 2) return null; src = src.replace(ANCH_LINE, `    team: ${JSON.stringify(team)},\n`); } return load(WANT.filter(n => has(src, n)), STORE, { src }); };
/** The build with tonight's play weighed into the usual count at k regulations (the shipped weight is Infinity: none); null where the copy has no such line. */
const FBK = 'const TEAM_FB_K = Infinity;', withK = k => (SRC.split(FBK).length === 2 ? build(SRC.replace(FBK, `const TEAM_FB_K = ${k};`)) : null);
SRC = require('./_soc').noSoc(SRC); // (what is left of a match by the minutes, as when these rules were written: soccer's own clock — the added time, late cards — has its own checks, tests/soccer_clock_unit.js)
const S = build(SRC), S6 = withK(6), BASE = '83a2b52', bsrc = gitShow(BASE), O = bsrc ? build(bsrc) : null;
if (!bsrc) noHistory(check, BASE, '1.79.0 (M3) against 1.70.12');
const near = (a, b, d = 1e-9) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) < d;
const tryV = f => { try { return f(); } catch (e) { return { err: String(e && e.message || e) }; } };

const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const PM = { nba: 12, wnba: 10, ncaam: 20, ncaaw: 10, nhl: 20, nfl: 15, ncaaf: 15, soccer: 45 }, RP = { nba: 4, wnba: 4, ncaam: 2, ncaaw: 4, nhl: 3, nfl: 4, ncaaf: 4, soccer: 2 };
function gameAt(sport, m, sc = [0, 0], extra = {}) { // the game at minute m of regulation, Real's clock (soccer counts up)
  const pm = PM[sport], P = RP[sport]; let per = Math.min(P, Math.floor(m / pm) + 1), left = per * pm - m, tm, ts; if (m >= P * pm) { per = P; left = 0; }
  if (sport === 'soccer') { tm = Math.floor(m); ts = Math.round((m - tm) * 60); per = m < 45 ? 1 : 2; } else { tm = Math.floor(left); ts = Math.round((left - tm) * 60); }
  return { id: 7, sport, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'AWY', name: 'Aways' }, homeTeam: { key: 'HOM', name: 'Homes' }, period: per, periodName: String(per), timeRemainingMinutes: tm, timeRemainingSeconds: ts, awayTeamScore: sc[0], homeTeamScore: sc[1], seasonType: 'regular', dateTime: new Date(Date.now() - 3600e3).toISOString(), ...extra };
}
const recOf = (sport, pp, team_stats = [], team_picks = [], more = {}) => ({ at: Date.now() - 7200e3, kind: 'pre', sport, label: 'AWY @ HOM', names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, bar: 60, fracRaw: 1, pred: { summary: 's', winner: { team: 'Homes', win_probability: 55 }, projected_points: { away: pp[0], home: pp[1] }, period_points: [], team_stats, market_reads: [], team_picks, player_props: [], player_projections: [] }, ...more });
const LIVE = (frac, away, home, pnum) => ({ kind: 'live', fracRaw: frac, frac, live: { away, home, pnum } });
const tbOf = (a, h) => [{ teamId: 1, statValues: sv(a) }, { teamId: 2, statValues: sv(h) }];
const row = (team, stat, value, more = {}) => ({ team, stat, value, ...more });
const pickOf = (market, team, counts, pick, projection, more = {}) => ({ market, team, counts, pick, ...(projection != null ? { projection } : {}), confidence: 60, reason: '', ...more });
function world(X, rec, game, tb, box = []) {
  Object.assign(X.cur, { sport: rec.sport, key: `${rec.sport}:7`, gameId: 7, watch: { id: 7, sport: rec.sport }, game, gameAt: Date.now(), data: rec, preds: { pre: rec.live ? null : rec, live: rec.live ? rec : null, half: null, live2: null }, phase: 'done', liveTeamBox: tb, liveBox: box, livePeriods: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, finalBox: undefined });
}
const price = (X, rec, game, tb, pick, box = []) => { if (!X || !X.trackPick0) return null; world(X, rec, game, tb, box); return tryV(() => X.trackPick0(pick, false, rec, game, box, false, false, {})); };
const tab = (X, rec, game, tb, r, box = []) => { if (!X || !X.projLive) return null; world(X, rec, game, tb, box); return tryV(() => { const L = X.projLive(rec); return L && L.team(r); }); };
const more = st => (st && st.nums && Number.isFinite(+st.nums.more) ? +st.nums.more : NaN);

// ---------------------------------------------------------------------------------------------------------------------------------------
// 1 — as shipped (no weight in ANCH.team) every team number the reading has is 1.70.12's to the last digit
if (O) {
  const SP = { // sport → [score, [market words, counts, its line, the whole game's number, Real's column → its value at a share f]]
    nba: [[112, 114], [['Threes', 'threes', 12.5, 13.5, f => ({ '3fg': `${Math.round(11 * f)}/${Math.round(36 * f)}` })], ['Rebounds', 'rebounds', 45.5, 46, f => ({ reb: Math.round(50 * f) })], ['Offensive Rebounds', 'rebounds', 10.5, 11, f => ({ oreb: Math.round(8 * f), reb: Math.round(50 * f) })], ['Points in the Paint', 'other', 46.5, 48, f => ({ pip: 2 * Math.round(20 * f), fg: '30/60' })], ['Field Goals Attempted', 'other', 87.5, 88, f => ({ fg: `${Math.round(41 * f)}/${Math.round(90 * f)}` })]]],
    ncaam: [[72, 75], [['Rebounds', 'rebounds', 34.5, 35, f => ({ reb: Math.round(30 * f) })], ['Turnovers', 'turnovers', 11.5, 12, f => ({ to: Math.round(15 * f) })]]],
    ncaaw: [[68, 64], [['Free Throws', 'free throws', 11.5, 12, f => ({ fts: `${Math.round(14 * f)}/${Math.round(18 * f)}` })]]],
    wnba: [[84, 82], [['Assists', 'assists', 19.5, 20, f => ({ ast: Math.round(17 * f) })]]],
    nhl: [[3.1, 2.9], [['Shots on Goal', 'shots on goal', 28.5, 30, f => ({ sog: Math.round(24 * f) })], ['Hits', 'hits', 21.5, 23, f => ({ hits: Math.round(30 * f) })], ['Penalty Minutes', 'penalty minutes', 7.5, 8, f => ({ pim: 2 * Math.round(4 * f) })], ['Power Play Goals', 'other', 0.5, 0.7, f => ({ ppo: Math.round(4 * f), 'pp%': '0.0' })]]],
    soccer: [[1.4, 1.3], [['Corners', 'corners', 4.5, 5.4, f => ({ cor: Math.round(6 * f) })], ['Shots on Target', 'shots on target', 3.5, 4.6, f => ({ sot: Math.round(3 * f) })], ['Cards', 'cards', 1.5, 2.2, f => ({ yellow: Math.round(2 * f), red: 0 })]]],
    nfl: [[23, 24], [['Total Yards', 'yards', 349.5, 360, f => ({ yds: Math.round(300 * f), td: 0 })], ['Sacks', 'sacks', 2.5, 2.6, f => ({ sack: Math.round(2 * f) })]]],
    ncaaf: [[27, 31], [['Rushing Yards', 'yards', 149.5, 160, f => ({ ruyds: Math.round(190 * f), td: 0 })]]],
  };
  let n = 0; const bad = [], NEW = new Set(['fb', 'ph', 'aw']);
  const strip = st => st && { p: st.p, txt: st.txt, done: st.done, nums: st.nums && JSON.stringify(Object.fromEntries(Object.entries(st.nums).filter(([k]) => !NEW.has(k)))) };
  const same = (lab, rec, g, tb, pick) => { const a = price(S, rec, g, tb, pick), b = price(O, rec, g, tb, pick); if (b) n++; if ((b && b.err) || JSON.stringify(strip(a)) !== JSON.stringify(strip(b)) || (a && a.nums && (a.nums.fb || a.nums.ph || a.nums.aw))) bad.push([lab, a && a.p, b && (b.err || b.p), more(a), more(b)]); };
  const rowBad = []; let rn = 0;
  for (const [sp, [pp, list]] of Object.entries(SP)) for (const [mk, cnt, L, pj, at] of list) for (const f of [0, 0.1, 0.25, 0.5, 0.75, 0.97]) {
    const m = Math.min(PM[sp] * RP[sp] * f + (sp === 'soccer' ? 0 : 0.0001), PM[sp] * RP[sp] - 0.2), g = gameAt(sp, m, [Math.round(pp[0] * f), Math.round(pp[1] * f)]), tb = tbOf(at(f), at(f * 0.9));
    const rows = [row('AWY', mk, pj), row('HOM', mk, pj * 0.9)];
    for (const [who, team, k] of [['AWY', 'AWY', 1], ['Total', 'game', 1.9]]) for (const side of ['Over', 'Under']) {
      const pick = pickOf(`${who} ${mk}`, team, cnt, `${side} ${Math.floor(L * k) + 0.5}`, +(pj * k).toFixed(2)); same(`${sp} ${mk} ${team} ${side} @${f}`, recOf(sp, pp, rows, [pick]), g, tb, pick);
      if (f >= 0.5) { const h = Math.round(+Object.values(at(0.5))[0].toString().split('/')[0] * k) || 0, inp = { ...pick, projection: Math.max(pick.projection, h + 1), at0: h }; same(`${sp} ${mk} ${team} ${side} in-game @${f}`, recOf(sp, pp, rows, [inp], LIVE(0.5, Math.round(pp[0] / 2), Math.round(pp[1] / 2), sp === 'nhl' ? 2 : 2)), g, tb, inp); }
    }
    const r1 = recOf(sp, pp, rows, []), x = tab(S, r1, g, tb, rows[0]), y = tab(O, r1, g, tb, rows[0]); rn++; if (JSON.stringify(x) !== JSON.stringify(y)) rowBad.push([sp, mk, f, x, y]);
  }
  { // a part of the game and the rest of it, overtime and level at the end of regulation, a side's own row in the duel
    const half = pickOf('AWY 1st Half Threes', 'AWY', 'threes', 'Over 6.5', 7), rest = pickOf('AWY Threes — rest of the game', 'AWY', 'threes', 'Over 5.5', 6, { at0: 5 });
    same('nba 1st half', recOf('nba', [112, 114], [], [half]), gameAt('nba', 14), tbOf({ '3fg': '4/11' }, { '3fg': '5/15' }), half);
    same('nba rest of the game', recOf('nba', [112, 114], [], [rest], LIVE(0.5, 55, 56, 2)), gameAt('nba', 32, [75, 76]), tbOf({ '3fg': '8/20' }, { '3fg': '5/15' }), rest);
    const reb = pickOf('AWY Rebounds', 'AWY', 'rebounds', 'Over 49.5', 46), rO = recOf('nba', [112, 114], [row('AWY', 'Rebounds', 46)], [reb]);
    same('nba overtime', rO, { ...gameAt('nba', 48, [110, 110]), period: 5, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 0 }, tbOf({ reb: 45 }, { reb: 44 }), reb);
    same('nba End 4th level', rO, { ...gameAt('nba', 48, [110, 110]), periodName: 'End 4th' }, tbOf({ reb: 45 }, { reb: 44 }), reb);
    const duel = pickOf('Most Corners', 'AWY', 'corners', 'AWY'), hc = pickOf('Corner Handicap', 'AWY', 'corners', 'AWY -1.5');
    for (const m of [10, 30, 60, 85]) for (const d of [duel, hc]) same(`soccer ${d.market} @${m}`, recOf('soccer', [1.4, 1.3], [row('AWY', 'Corners', 5.4), row('HOM', 'Corners', 4.8)], [d]), gameAt('soccer', m), tbOf({ cor: Math.round(m / 20) }, { cor: Math.round(m / 18) }), d);
  }
  check(`1a wherever the reading has a number the card is 1.70.12's to the last digit — price, words and every number (${n} states: 8 sports, both sides, pre-game and in-game readings, a half, the rest, overtime, the duels)`, !bad.length && n > 400, bad.slice(0, 4));
  check(`1b … and the Projections tab's row with no pick on it (${rn} rows)`, !rowBad.length && rn > 100, rowBad.slice(0, 3));
}
check('1c no team weight is shipped: ANCH.team is empty', !!S.ANCH && Object.keys(S.ANCH.team).length === 0, S.ANCH && S.ANCH.team);

// ---------------------------------------------------------------------------------------------------------------------------------------
// 2 — no number in the reading: the league's usual count over the time left, flagged — never this game's pace (the audit's C3, C4)
{ // C4: men's college points in the paint, a 6-point burst at 10'–12' — 1.70.12: 32.0 → 46.7 at 99.9 % → 44.0 → 37.3
  const pick = pickOf('AWY Points in the Paint', 'AWY', 'other', 'Over 30.5'), rec = recOf('ncaam', [72, 75], [], [pick]);
  const at = (X, m, v) => price(X, rec, gameAt('ncaam', m, [Math.round(1.8 * m), Math.round(1.9 * m)]), tbOf({ pip: v, fg: '10/20' }, { pip: Math.round(0.75 * m), fg: '10/20' }), pick), on = st => (st && st.nums ? +st.nums.have + more(st) : NaN);
  const P = [[10, 8], [12, 14], [20, 22], [30, 28]].map(([m, v]) => at(S, m, v)), T = P.map(on), jump = Math.max(...T) - T[0], back = Math.max(...T) - T[3];
  check('2a the burst: on track for 38 at most a moment later, never 46.7 — up by less than the 6 it scored and 2 more, back by under 4', T.every(Number.isFinite) && T[1] < 40 && jump < 8 && back < 4, T);
  check('2a2 … it moves by what was scored less the time that went by, nothing more: 8 at 10\', 14 at 12\' — 6 up, 2\' of the usual count down', near(T[1] - T[0], 6 - (P[0].nums.more / 30) * 2, 1e-6), T);
  check('2b … and no 99.9 %: the chance stays under 95 % after it', P[1] && P[1].p < 0.95 && P[1].p > P[0].p, P.map(x => x && x.p));
  check('2c … flagged as the fallback it is (nums.fb "typ"), its spread on it (nums.ph, nums.spread.ph)', P.every(x => x && x.nums && x.nums.fb === 'typ' && x.nums.ph > 1 && x.nums.spread.ph > 1), P[1] && P[1].nums);
  if (O) check('2d (1.70.12 did read 46.7 at 99.9 %)', near(on(at(O, 12, 14)), 46.667, 0.01) && at(O, 12, 14).p > 0.998, on(at(O, 12, 14)));
  const quiet = at(S, 6, 6), small = at(S, 10, 4), oPair = O ? [at(O, 6, 6), at(O, 10, 4)] : [null, null];
  check('2e … priced only where 1.70.12 priced it: a fifth of regulation played and a count of 5 (Real\'s college boxes often send this column as 0)', quiet === null && small === null && oPair[0] === null && oPair[1] === null, [quiet, small]);
}
{ // the usual count: NBA rebounds (88 a game, both sides)
  const pick = pickOf('AWY Rebounds', 'AWY', 'rebounds', 'Over 44.5'), rec = recOf('nba', [112, 114], [], [pick]), at = (X, m, v, h = Math.round((44 * m) / 48)) => price(X, rec, gameAt('nba', m), tbOf({ reb: v }, { reb: h }), pick);
  const z = at(S, 0, 0), hot = at(S, 24, 30), cold = at(S, 24, 14), K = 6, want = v => ((v + K * 44) / (0.5 + K)) * 0.5;
  check('2f at the start its mean is the usual count, half the game\'s for a side (44)', near(more(z), 44), more(z));
  check('2g in play the usual rate over the time left, whatever the game has shown (22 more at the half: 52 on track after 30, 36 after 14) — tonight\'s play has no weight as shipped', S.TEAM_FB_K === Infinity && near(more(hot), 22) && near(more(cold), 22), [more(hot), more(cold), S.TEAM_FB_K]);
  check('2h … flagged; a count whose finals spread no wider than a Poisson\'s is priced as one (no nums.ph)', hot && hot.nums && hot.nums.fb === 'typ' && !hot.nums.ph && !hot.nums.aw, hot && hot.nums);
  const h6 = S6 && at(S6, 24, 30), c6 = S6 && at(S6, 24, 14);
  check('2i the weight still works where one is set (6 regulations): (count + K × 44) / (share played + K) × the share left, priced 1 + time left / (time played + K) wide', h6 && c6 && near(more(h6), want(30)) && near(more(c6), want(14)) && near(h6.nums.ph, 1 + 0.5 / (0.5 + K), 1e-3), [more(h6), more(c6), h6 && h6.nums && h6.nums.ph]);
  if (O) check('2j (1.70.12 had 22 more at the half whatever the game had shown)', near(more(at(O, 24, 30)), 22) && near(more(at(O, 24, 14)), 22), [more(at(O, 24, 30)), more(at(O, 24, 14))]);
  const ot = { ...gameAt('nba', 48, [110, 110]), period: 5, periodName: 'OT', timeRemainingMinutes: 5, timeRemainingSeconds: 0 }, end = { ...gameAt('nba', 48, [110, 110]), periodName: 'End 4th' }, p2 = pickOf('AWY Rebounds', 'AWY', 'rebounds', 'Over 52.5');
  const a = price(S, recOf('nba', [112, 114], [], [p2]), end, tbOf({ reb: 50 }, { reb: 41 }), p2), b = price(S, recOf('nba', [112, 114], [], [p2]), ot, tbOf({ reb: 50 }, { reb: 41 }), p2);
  const a6 = S6 && price(S6, recOf('nba', [112, 114], [], [p2]), end, tbOf({ reb: 50 }, { reb: 41 }), p2);
  check('2k overtime at the usual rate, and "End 4th" level the same — no step at its tip (with a weight, the whole of regulation as played)', near(more(a), 44 * (5 / 48)) && near(more(a), more(b)) && near(more(a6), ((50 + K * 44) / (1 + K)) * (5 / 48)), [more(a), more(b), more(a6)]);
}
{ // the league's own figures where TEAM_TYPICAL was well off Real's finals
  const pick = pickOf('AWY Giveaways', 'AWY', 'other', 'Over 12.5'), rec = recOf('nhl', [3.1, 2.9], [], [pick]), st = price(S, rec, gameAt('nhl', 0), tbOf({ gva: 0 }, { gva: 0 }), pick);
  check('2l the usual count is Real\'s own finals\' (NHL giveaways: 31 a game, 15.5 a side — TEAM_TYPICAL has 18)', near(more(st), 15.5), more(st));
  const wp = pickOf('AWY Rebounds', 'AWY', 'rebounds', 'Over 32.5'), ws = price(S, recOf('wnba', [84, 82], [], [wp]), gameAt('wnba', 0), tbOf({ reb: 0 }, { reb: 0 }), wp);
  check('2l2 … the WNBA\'s rebounds as its box counts them now: 35 a side (Real\'s team box counted team rebounds, 41 a side, until Aug 9 2026)', near(more(ws), 35), more(ws));
  check('2m … a reading\'s own number still meets only TEAM_TYPICAL\'s cap (left as it was: 18)', S.TEAM_TYPICAL.nhl.gva === 18 && S.TEAM_TYPICAL.nba.reb === 88, S.TEAM_TYPICAL.nhl.gva);
}
{ // nothing of the league's known: soccer's blocked shots (no figure anywhere)
  const pick = pickOf('AWY Blocked Shots', 'AWY', 'other', 'Over 9.5'), rec = recOf('soccer', [1.4, 1.3], [], [pick]), st = price(S, rec, gameAt('soccer', 45), tbOf({ blks: 6 }, { blks: 3 }), pick), f = st && +st.nums?.secs / 5400;
  check('2n with no league figure at all: this game\'s own rate, a side\'s pulled toward the two sides\' together, flagged "own" and as wide as so little says', st && st.nums && st.nums.fb === 'own' && more(st) < 5.5 && more(st) > 3 && st.nums.ph > 1.9, st && [more(st), f, st.nums && st.nums.ph]);
}
{ // the reading's own number before any fallback
  const pick = pickOf('AWY Rebounds', 'AWY', 'rebounds', 'Over 44.5'), g = gameAt('nba', 24), tb = tbOf({ reb: 24 }, { reb: 22 }), R = (rows, m = {}) => recOf('nba', [112, 114], rows, [pick], m);
  const st = price(S, R([row('AWY', 'Rebounds', 50)]), g, tb, pick);
  check('2o a pick with no projection takes the reading\'s own team_stats row (50 → 25 more at the half), no flag', near(more(st), 25) && !st.nums.fb && !st.nums.ph, [more(st), st && st.nums && st.nums.fb]);
  const part = pickOf('AWY 1st Half Rebounds', 'AWY', 'rebounds', 'Over 21.5'), s1 = price(S, recOf('nba', [112, 114], [row('AWY', 'Rebounds', 50)], [part]), gameAt('nba', 12), tbOf({ reb: 12 }, { reb: 11 }), part);
  check('2p … a part of the game that row\'s rate over the part\'s time left (12.5 more of the 1st half at 12\', never the whole game\'s 50)', near(more(s1), 12.5), more(s1));
  const live = R([row('AWY', 'Rebounds', 50, { at0: 24 }), row('HOM', 'Rebounds', 20, { at0: 22 })], LIVE(0.5, 55, 56, 2)), s2 = price(S, live, gameAt('nba', 36, [80, 80]), tbOf({ reb: 36 }, { reb: 30 }), pick);
  const p3 = pickOf('HOM Rebounds', 'HOM', 'rebounds', 'Over 44.5'), s3 = price(S, live, gameAt('nba', 36, [80, 80]), tbOf({ reb: 36 }, { reb: 30 }), p3);
  check('2q … an in-game reading\'s row from what the count stood at then ((50 − 24) / 2 = 13 more); a row at or under it is no projection: the fallback', near(more(s2), 13) && !s2.nums.fb && s3 && s3.nums && s3.nums.fb === 'typ', [more(s2), s3 && s3.nums && s3.nums.fb]);
}
/** A combo leg's draws of BOS's rebounds still to come, 30 so far at the half, from build X with BOS's row at `v` → { mean, ph, f } (f: the share left). */
const combo = (X, v) => tryV(() => {
  const fx = require('./_sgp_fx')(X, 60), F = fx.FX.nba(); F.team_stats = [row('BOS', 'Rebounds', v), row('DAL', 'Rebounds', 44)];
  const m = fx.moment(F, 0.5); fx.lend(X, m); X.tagBets(m.pred, m.rec.names, 'nba');
  const rec = { ...m.rec, sport: 'nba', pred: m.pred, names: m.rec.names, at: 1, label: m.rec.label }, prep = X.sgpPrep(rec, { recNow: rec, gameNow: m.game, data: { label: rec.label }, liveG: true }); prep.seed = 12345;
  prep.tat = { ...(prep.tat || {}), 'a|reb': 30, 'h|reb': 22 };
  const d = X.sgpVar(X.sgpSim(rec, prep), 'ts:a:reb').v, N = d.length; let m1 = 0, m2 = 0; for (let i = 0; i < N; i++) { const x = d[i] - 30; m1 += x / N; m2 += (x * x) / N; }
  return { mean: m1, ph: (m2 - m1 * m1) / m1, f: prep.base.fNow };
});
{ // the combos: a leg's rest and spread are the card's fallback
  const r = tryV(() => { const c = combo(S, 20), f = S.teamFb({ alts: S.teamStatAlts('rebounds'), sport: 'nba', team: 'a', v: 30, e: 1 - c.f, T: c.f }); return { ...c, want: f.rest, wph: f.phi }; });
  check('2r a combo\'s leg on a number the reading put under the count so far: the card\'s own fallback, its mean and its spread', !!r && !r.err && near(r.mean, r.want, 0.15) && near(r.ph, r.wph, 0.06), r);
  const none = tryV(() => S.sgpTeamPast([['zzz']], 'ncaam', 14, { fNow: 0.7 }, 9)), nil = tryV(() => S.sgpTeamPast([['zzz']], 'ncaam', 3, { fNow: 0.7 }, 2));
  check('2s … with no league figure, never this side\'s pace (14 at 30 % played: 27 more, not 14 / 0.3 × 0.7 = 32.7), and nothing from a count of 3', none && none.fb === 'own' && none.rest < 28 && nil === null, [none, nil]);
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// 3 — a finite weight, injected as a tuner would set it: the owner's formula, the honest spread, volume × conversion
{
  const X = build(SRC, { nhl: { sog: 30 } }), pick = pickOf('AWY Shots on Goal', 'AWY', 'shots on goal', 'Over 28.5', 30), rec = recOf('nhl', [3.1, 2.9], [row('AWY', 'Shots on Goal', 30)], [pick]), g = gameAt('nhl', 40), tb = tbOf({ sog: 16 }, { sog: 19 });
  const a = X && price(X, rec, g, tb, pick), b = price(S, rec, g, tb, pick), want = ((16 + 30 * 0.5) / (40 + 30)) * 20; // (prior 30 in 60' = 0.5 a minute; 16 in 40'; k = 30 minutes; 20' left)
  check('3a shots on goal at k = 30 minutes: (16 + 30 × 0.5) / (40 + 30) a minute × the 20 left = 8.86 more (10 at Infinity)', near(more(a), want, 1e-9) && near(more(b), 10), [more(a), want, more(b)]);
  check('3b … the chance as wide as the rate is uncertain: 1 + 20 / (40 + 30), a negative binomial of that spread, over a plain Poisson\'s for a line far off', a && near(a.nums.ph, 1 + 20 / 70, 1e-3) && near(a.p, X.nbChance(want, 1 + 20 / 70, 16, 28.5, true), 1e-9) && a.p > X.poisChance(want, 16, 28.5, true), a && [a.p, a.nums.ph]);
  check('3c … tonight\'s weight said on it: 40 / (40 + 30)', a && near(a.nums.aw, 4 / 7, 1e-3), a && a.nums.aw);
  check('3d nbChance at a spread of 1 is poisChance exactly, and its band poisQ\'s', !!S.nbChance && [[3.2, 2, 4.5], [22, 11, 30.5], [0.4, 0, 0.5]].every(([m, c, L]) => [true, false].every(o => S.nbChance(m, 1, c, L, o) === S.poisChance(m, c, L, o))) && S.nbQ && S.nbQ(8, 1, 0.9) === S.bandOf({ have: 0, more: 8, spread: { d: 'p', l: 8 } })[1], null);
  const nb = (m, ph) => { let mn = 0, sq = 0, prev = 0; for (let x = 0; x < 400; x++) { const c = X.nbChance(m, ph, 0, x + 0.5, false), q = c - prev; prev = c; mn += x * q; sq += x * x * q; } return [mn, (sq - mn * mn) / mn]; }, chk = X && X.nbChance ? nb(12, 1.8) : [NaN, NaN];
  check('3e … past 1 its mean and its variance over it are the ones asked for (12, 1.8)', near(chk[0], 12, 1e-6) && near(chk[1], 1.8, 1e-5), chk);
  const early = X && price(X, rec, gameAt('nhl', 10), tbOf({ sog: 4 }, { sog: 5 }), pick), bw = early && X.bandOf(early.nums), bp = early && X.bandOf({ ...early.nums, spread: { ...early.nums.spread, ph: undefined } });
  check('3f the likely range is that wider count\'s too (10 minutes in), narrowing to nothing as its time runs out', bw && bp && bw[1] - bw[0] > bp[1] - bp[0] && X.bandOf(early.nums, 0).every(x => x === 4), [bw, bp]);
  const in1 = pickOf('AWY Shots on Goal', 'AWY', 'shots on goal', 'Over 28.5', 30, { at0: 10 }), r1 = recOf('nhl', [3.1, 2.9], [], [in1], LIVE(2 / 3, 1, 0, 1)), c = X && price(X, r1, g, tb, in1); // (read at 20' with 10: 20 more in 40' = 0.5 a minute; 6 in the 20' since)
  check('3g an in-game reading\'s prior and tonight\'s play both count from its own moment: (6 + 30 × 0.5) / (20 + 30) × 20 = 8.4', near(more(c), ((6 + 15) / 50) * 20, 1e-9), more(c));
  const t0 = X && price(X, rec, gameAt('nhl', 0), tbOf({ sog: 0 }, { sog: 0 }), pick); // (nothing played yet: the prior itself, as uncertain as its weight says)
  check('3g2 … at the reading\'s own moment the number is the prior itself, its spread the weight\'s own (1 + 60 / 30)', t0 && near(more(t0), 30) && near(t0.nums.ph, 3, 1e-3) && !t0.nums.aw, t0 && [more(t0), t0.nums.ph]);
  const Y = build(SRC, { nhl: { hits: { ph: 1.7 } } }), hp = pickOf('AWY Hits', 'AWY', 'hits', 'Over 24.5', 22), hr = recOf('nhl', [3.1, 2.9], [row('AWY', 'Hits', 22)], [hp]), h1 = Y && price(Y, hr, g, tbOf({ hits: 16 }, { hits: 12 }), hp), h0 = price(S, hr, g, tbOf({ hits: 16 }, { hits: 12 }), hp);
  const Z = build(SRC, { nba: { reb: { ph: 1.5 } } }), cz = Z && combo(Z, 50), cs = combo(S, 50);
  check('3h2 … the combos draw it as wide (rebounds at 1.5; as shipped the plain Poisson), the same number', cz && !cz.err && near(cz.ph, 1.5, 0.07) && near(cs.ph, 1, 0.05) && near(cz.mean, 20, 0.2) && near(cs.mean, 20, 0.2), [cz, cs]);
  check('3h { ph } alone widens a count\'s chance to its own measured spread and moves no projection', h1 && h0 && more(h1) === more(h0) && near(h1.nums.ph, 1.7) && h1.p > h0.p && !h1.nums.aw, h1 && [more(h1), more(h0), h1.p, h0.p]);
}
{ // the audit's C8: three power plays drawn moved nothing
  const X = build(SRC, { nhl: { ppg: { v: 30, e: 25 } } }), pick = pickOf('AWY Power Play Goals', 'AWY', 'other', 'Over 0.5', 0.7), rec = recOf('nhl', [3.1, 2.9], [], [pick]);
  const at = (Y, ppo) => price(Y, rec, gameAt('nhl', 20, [1, 0]), tbOf({ ppo, 'pp%': '0.0' }, { ppo: 1, 'pp%': '0.0' }), pick), one = X && at(X, 1), three = X && at(X, 3), un = X && at(X, -1), s1 = at(S, 1), s3 = at(S, 3);
  check('3i power-play goals as power plays × conversion: three drawn in the 1st period lift the chance of one over one drawn', one && three && three.p > one.p + 0.05, [one && one.p, three && three.p]);
  const c = 0.7 / 3, want = ((3 + (30 / 60) * 3) / (1 / 3 + 30 / 60)) * (2 / 3) * ((0 + 25 * c) / (3 + 25)); // (the usual 6 a game: 3 a side; 20' of 60 played)
  check('3j … expected = the shrunk power plays × the time left × the shrunk conversion', near(more(three), want, 1e-9), [more(three), want]);
  check('3k … Real\'s ppo of -1 is unread: the reading\'s own rate (and as shipped the power plays drawn move nothing, as 1.70.12)', near(more(un), more(s1)) && s1.p === s3.p, [more(un), more(s1)]);
}
{ // basketball: tries from the reading's row, else the side's own usual kept on the reading (sh), else the league's
  const X = build(SRC, { nba: { '3fg': { v: 24, e: 150 } } }), pick = pickOf('AWY Threes', 'AWY', 'threes', 'Over 12.5', 13.5), g = gameAt('nba', 24);
  const at = (rows, m = {}, made = '5/30') => X && price(X, recOf('nba', [112, 114], [row('AWY', 'Threes', 13.5), ...rows], [pick], m), g, tbOf({ '3fg': made }, { '3fg': '6/18' }), pick);
  const F = (V, sv0, made) => { const vr = (sv0 + 0.5 * V) / 1, q = (made + 150 * (13.5 / V)) / (sv0 + 150); return vr * 0.5 * q; }; // (k 24' = half of regulation; half played, half left)
  check('3l threes as tries × conversion, the tries\' prior the reading\'s own row (37)', near(more(at([row('AWY', '3-Point Field Goals Attempted', 37)])), F(37, 30, 5), 1e-9) && more(at([row('AWY', '3-Point Field Goals Attempted', 37)])) > more(at([row('AWY', '3-Point Field Goals Attempted', 37)], {}, '5/12')), [more(at([row('AWY', '3-Point Field Goals Attempted', 37)])), F(37, 30, 5)]);
  check('3m … else the side\'s usual tries kept on the reading (sh: 400 threes tried in 10 games → 40), else the league\'s (75 a game → 37.5)', near(more(at([], { sh: { 1: [400, 880, 130, 400, 180, 230, 10] } })), F(40, 30, 5), 1e-9) && near(more(at([])), F(37.5, 30, 5), 1e-9), [more(at([], { sh: { 1: [400, 880, 130, 400, 180, 230, 10] } })), more(at([]))]);
}

// ---------------------------------------------------------------------------------------------------------------------------------------
// 4 — defect 6: soccer's card window reads the reading's own cards (it was 2.80 more at 30' whether the reading had 2.5, 4.2 or 7.5)
{
  const g = gameAt('soccer', 30), tb = tbOf({ yellow: 1, red: 0 }, { yellow: 0, red: 0 }), W = (X, rec, gg = g, t = tb) => { world(X, rec, gg, t); return tryV(() => X.winRest(rec, gg, 'soccer', 'cards')); };
  const card = n => pickOf('Total Cards', 'game', 'cards', 'Over 3.5', n), R = (rows, picks, m) => recOf('soccer', [1.4, 1.3], rows, picks, m), left = r => (r && Number.isFinite(+r.more) ? +r.more : NaN);
  const f = O ? left(W(O, R([], [card(4.2)]))) / 4.2 : 2 / 3; // (the share of the match left as the tracker has it at 30')
  const lo = left(W(S, R([], [card(2.5)]))), hi = left(W(S, R([], [card(7.5)])));
  check('4a the window\'s cards still to come are the reading\'s own number over the time left: 2.5 → 1.67, 7.5 → 5.0 at 30\'', near(lo, 2.5 * f, 1e-6) && near(hi, 7.5 * f, 1e-6) && near(f, 2 / 3, 0.02), [lo, hi, f]);
  if (O) check('4b (1.70.12 had 2.80 for both)', near(left(W(O, R([], [card(2.5)]))), left(W(O, R([], [card(7.5)])))), left(W(O, R([], [card(2.5)]))));
  const rows = left(W(S, R([row('AWY', 'Cards', 3), row('HOM', 'Cards', 3)], [])));
  check('4c with no card pick, the two sides\' rows added (6 → 4.0)', near(rows, 6 * f, 1e-6), rows);
  const st = price(S, R([], [card(7.5)]), g, tb, card(7.5));
  check('4d … the same number as its "Total Cards" card', near(more(st), hi), [more(st), hi]);
  const none = left(W(S, R([], [])));
  check('4e with neither, the league\'s usual cards over the time left (4.2)', near(none, 4.2 * f, 1e-6), none);
  const wn = left(W(S, R([row('AWY', 'Cards', 3, { at0: 1 }), row('HOM', 'Cards', 4, { at0: 2 })], [], LIVE(0.5, 0, 0, 1)), gameAt('soccer', 46), tbOf({ yellow: 1, red: 0 }, { yellow: 2, red: 0 })));
  check('4f an in-game reading\'s rows from what each side had then ((3 − 1) + (4 − 2) = 4 more of the 2nd half)', near(wn, 4, 0.15), wn);
}
// 5 — defect 7: soccer's count duel from its rows' at0
{
  const pick = pickOf('Most Corners', 'AWY', 'corners', 'AWY'), rec = recOf('soccer', [1.4, 1.3], [row('AWY', 'Corners', 6, { at0: 1 }), row('HOM', 'Corners', 8, { at0: 5 })], [pick], LIVE(0.5, 0, 0, 2));
  const g = gameAt('soccer', 45.5), tb = tbOf({ cor: 1 }, { cor: 5 }), ex = st => { const m = st && /expected ~([\d.]+) more to ~([\d.]+)/.exec(st.txt || ''); return m ? [+m[1], +m[2]] : [NaN, NaN]; };
  const a = price(S, rec, g, tb, pick), b = O && price(O, rec, g, tb, pick);
  check('5a read at the half with corners 1–5 and rows of 6 and 8: AWY has ~5 more to come, HOM ~3', near(ex(a)[0], 5, 0.15) && near(ex(a)[1], 3, 0.15), a && a.txt);
  if (O) check('5b (1.70.12 had ~3 to ~4, half of each row whatever had been taken), so AWY\'s chance is up from it', near(ex(b)[0], 3, 0.15) && near(ex(b)[1], 4, 0.15) && a && a.p > b.p, b && [b.txt, b.p, a && a.p]);
  const r2 = recOf('soccer', [1.4, 1.3], [row('AWY', 'Corners', 6), row('HOM', 'Corners', 8)], [pick], LIVE(0.5, 0, 0, 2)), c = price(S, r2, g, tb, pick);
  check('5c a row saved without its at0 keeps its share, as before', near(ex(c)[0], 3, 0.15) && near(ex(c)[1], 4, 0.15), c && c.txt);
  const cards = [['AWY', 1], ['HOM', 5]].map(([k, h], i) => { const p = pickOf(`${k} Corners`, k, 'corners', 'Over 9.5', [6, 8][i], { at0: h }); return more(price(S, { ...rec, pred: { ...rec.pred, team_picks: [p] } }, g, tb, p)); });
  check('5d … and the duel\'s two rests are the two sides\' own cards\' ("AWY Corners", "HOM Corners")', near(cards[0], ex(a)[0], 0.06) && near(cards[1], ex(a)[1], 0.06), [cards, ex(a)]);
}
{ // a duel with no rows of the reading's: each side's usual corners, as widely as that is known
  const pick = pickOf('Most Corners', 'AWY', 'corners', 'AWY'), st = price(S, recOf('soccer', [1.4, 1.3], [], [pick]), gameAt('soccer', 45.5), tbOf({ cor: 2 }, { cor: 3 }), pick);
  const own = tryV(() => { const f = S.teamFb({ alts: S.teamStatAlts('corners'), sport: 'soccer', team: 'a', v: 2, e: 0, T: 1 }); let e = NaN; for (let i = 0; i < 400; i++) { const T = 0.3 + i / 1000, q = S.teamFb({ alts: S.teamStatAlts('corners'), sport: 'soccer', team: 'a', v: 2, e: 1 - T, T }); if (Math.abs(q.rest - +/expected ~([\d.]+)/.exec(st.txt)[1]) < 0.005) { e = T; break; } } return { f, e }; });
  const p = tryV(() => { const T = own.e, a = S.teamFb({ alts: S.teamStatAlts('corners'), sport: 'soccer', team: 'a', v: 2, e: 1 - T, T }), h = S.teamFb({ alts: S.teamStatAlts('corners'), sport: 'soccer', team: 'h', v: 3, e: 1 - T, T }); let s = 0, prev = 0; for (let j = 0; j < 80; j++) { const c = S.nbChance(h.rest, h.phi, 0, j + 0.5, false), pj = c - prev; prev = c; s += pj * S.nbChance(a.rest, a.phi, 2, 3 + j + 0.5, true); } return s; });
  check('5e with no rows: each side\'s usual count, the two as wide as that is known', st && !st.err && Number.isFinite(p) && near(st.p, p, 0.01), [st && st.txt, st && st.p, p]);
}
// 6 — one number: the Projections tab's row says what its card says
{
  const g = gameAt('nba', 24), tb = tbOf({ reb: 22, fts: '9/12' }, { reb: 21, fts: '8/11' }), pick = pickOf('AWY Rebounds', 'AWY', 'rebounds', 'Over 47.5', 49), rows = [row('AWY', 'Rebounds', 46), row('HOM', 'Rebounds', 44)], rec = recOf('nba', [112, 114], rows, [pick]);
  const st = price(S, rec, g, tb, pick), x = tab(S, rec, g, tb, rows[0]), y = O && tab(O, rec, g, tb, rows[0]), z = tab(S, rec, g, tb, rows[1]);
  check('6a a pick at 49 on a row of 46: the card and the tab both say 24.5 more at the half', near(more(st), 24.5) && x && near(x.more, 24.5) && x.have === st.nums.have, [more(st), x]);
  if (O) check('6b (1.70.12 had 23 on the tab beside the card\'s 24.5)', y && near(y.more, 23), y);
  check('6c … a row with no pick on it keeps its own number (44 → 22)', z && near(z.more, 22), z);
  if (O) { const k = price(O, rec, g, tb, pick); check('6d the card itself is as it was: a pick\'s own projection keeps its meaning', k && st && k.p === st.p && more(k) === more(st), [k && k.p, st && st.p]); }
  const alt = [pickOf('AWY 1st Half Rebounds', 'AWY', 'rebounds', 'Over 22.5', 24), pickOf('AWY Rebound Handicap', 'AWY', 'rebounds', 'Over 1.5', 3), pickOf('Total Rebounds', 'game', 'rebounds', 'Over 89.5', 97), pickOf('HOM Rebounds', 'HOM', 'rebounds', 'Over 47.5', 49)].map(p => tab(S, recOf('nba', [112, 114], rows, [p]), g, tb, rows[0]));
  check('6e a pick on a part, a handicap, the game\'s total or the other side is no card on that row: its own 23', alt.every(q => q && near(q.more, 23)), alt.map(q => q && q.more));
  const rung = pickOf('AWY Rebounds', 'AWY', 'rebounds', '48+', 49), rx = tab(S, recOf('nba', [112, 114], rows, [rung]), g, tb, rows[0]), rs = price(S, recOf('nba', [112, 114], rows, [rung]), g, tb, rung);
  check('6f a rung ("48+") is a card too', rx && near(rx.more, 24.5) && near(more(rs), 24.5), [rx, more(rs)]);
  const pc = pickOf('AWY Free Throw Percentage', 'AWY', 'free throws', 'Over 78.5', 79), fr = [row('AWY', 'Free Throws Made', 18)], fx = tab(S, recOf('nba', [112, 114], fr, [pc]), g, tb, fr[0]);
  check('6g a percentage on the same column is not the count (18 → 9 more, never 79\'s)', fx && near(fx.more, 9), fx);
  { // football's field goals: the card's entry (its kickers' lines) and the row's are one count
    const fg = pickOf('AWY Field Goals', 'AWY', 'field goals', 'Over 1.5', 2.4), fr2 = [row('AWY', 'Field Goals', 1.6)], rf = recOf('nfl', [23, 24], fr2, [fg]), gf = gameAt('nfl', 30, [10, 7]), bf = [{ teamId: 1, statValues: sv({ fg: '1/1', xp: '1/1' }) }, { teamId: 2, statValues: sv({ fg: '0/1', xp: '1/1' }) }, { teamId: 1, statValues: sv({ ruyds: 40, rutd: 0, td: 0 }) }, { teamId: 2, statValues: sv({ ruyds: 40, rutd: 0, td: 0 }) }];
    const cf = price(S, rf, gf, tbOf({ td: 0 }, { td: 0 }), fg, bf), tf = tab(S, rf, gf, tbOf({ td: 0 }, { td: 0 }), fr2[0], bf);
    check('6g2 football\'s field goals (counted from the kickers): the tab says its card\'s number too (2.4 → 1.2 more at the half)', near(more(cf), 1.2) && tf && near(tf.more, 1.2) && tf.have === 1, [cf && (cf.err || more(cf)), tf]); }
  const lv = LIVE(0.5, 55, 56, 2), in0 = pickOf('AWY Rebounds', 'AWY', 'rebounds', 'Over 44.5', 20, { at0: 22 }), rl = [row('AWY', 'Rebounds', 20, { at0: 22 })], recL = recOf('nba', [112, 114], rl, [in0], lv), g2 = gameAt('nba', 36, [80, 80]), t2 = tbOf({ reb: 33 }, { reb: 30 });
  const s2 = price(S, recL, g2, t2, in0), x2 = tab(S, recL, g2, t2, rl[0]);
  check('6h an in-game reading\'s rest-of-game number (20 at 22 so far): both say 10 more after three quarters', near(more(s2), 10) && x2 && near(x2.more, 10), [more(s2), x2]);
}
done();
