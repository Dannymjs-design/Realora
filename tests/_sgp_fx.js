// 1.32 — the combos' test fixtures (moved out of v132_sgp_model_unit.js so the grading and learning tests read the same games):
//   const { FX, IDS, moment, lend, build } = require('./_sgp_fx')(S, T);   S: a loaded script with fracLeftRaw and goalCurve; T: the bar
module.exports = (S, T) => {
// ── fixtures ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
const sv = o => Object.entries(o).map(([stat, v]) => (Array.isArray(v) ? { stat, value: String(v[0]), low: String(v[1]), high: String(v[2]) } : { stat, value: String(v) }));
const tp = (market, pick, team, conf, extra = {}) => ({ market, pick, team, counts: 'score', confidence: conf, reason: 'r', against: 'a', ...extra });
const ts = (market, pick, team, counts, proj, conf, extra = {}) => ({ market, pick, team, counts, projection: proj, confidence: conf, reason: 'r', against: 'a', ...extra });
const pp = (player, team, market, line, pick, proj, lo, hi, conf, extra = {}) => ({ player, team, market, line: String(line), pick, projection: proj, range_low: lo, range_high: hi, confidence: conf, reason: 'r', against: 'a', ...extra });
const FX = {
  nba: () => ({
    sport: 'nba', A: 'BOS', H: 'DAL', names: { a: ['BOS', 'Boston', 'Celtics'], h: ['DAL', 'Dallas', 'Mavericks'] }, ppts: { away: 116, home: 110 },
    parts: ['Q1', 'Q2', 'Q3', 'Q4'].map(p => ({ period: p, away: 29, home: 27.5 })),
    team_stats: [{ stat: 'Threes', team: 'BOS', value: 15 }, { stat: 'Threes', team: 'DAL', value: 13 }, { stat: 'Rebounds', team: 'BOS', value: 45 }, { stat: 'Rebounds', team: 'DAL', value: 44 }],
    team_picks: [tp('Moneyline', 'BOS', 'BOS', 68), tp('Spread', 'BOS -4.5', 'BOS', 62, { alt_pick: 'BOS +2.5', alt_confidence: 78 }), tp('Total Points', 'Over 218.5', 'game', 70),
      tp('BOS Team Total', 'Over 110.5', 'BOS', 70), tp('1st Half Total', 'Over 110.5', 'game', 61), ts('BOS Threes', 'Over 13.5', 'BOS', 'threes', 15, 66), ts('Total Rebounds', 'Over 85.5', 'game', 'rebounds', 89, 64)],
    proj: [
      { player: 'Jayson Tatum', team: 'BOS', stats: sv({ pts: [27.4, 20, 35], reb: [8.2, 5, 12], ast: [4.9, 2, 8], '3fg': [3.3, 1, 6], min: ['36', '32', '40'] }) },
      { player: 'Jaylen Brown', team: 'BOS', stats: sv({ pts: [23.1, 16, 30], reb: [6.2, 3, 9], ast: [3.6, 1, 6], min: ['34', '30', '38'] }) },
      { player: 'Luka Doncic', team: 'DAL', stats: sv({ pts: [31.2, 24, 40], reb: [8.8, 5, 12], ast: [8.4, 5, 12], '3fg': [3.7, 1, 6], min: ['37', '33', '41'] }) },
      { player: 'Kyrie Irving', team: 'DAL', stats: sv({ pts: [24.3, 17, 31], ast: [5.1, 2, 8], min: ['35', '31', '39'] }) }],
    props: [pp('Jayson Tatum', 'BOS', 'Points', 24.5, 'over', 27.4, 20, 35, 66), pp('Luka Doncic', 'DAL', 'Assists', 6.5, 'over', 8.4, 5, 12, 70), pp('Jayson Tatum', 'BOS', 'Pts + Reb + Ast', 36.5, 'over', 40.5, 31, 50, 67),
      pp('Jaylen Brown', 'BOS', 'Points', 26.5, 'under', 23.1, 16, 30, 63), pp('Luka Doncic', 'DAL', 'Threes', 2.5, 'over', 3.7, 1, 6, 61)],
  }),
  soccer: () => {
    const h1 = S.goalCurve(0.5);
    return {
      sport: 'soccer', A: 'FUL', H: 'TOT', names: { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham', 'Spurs'] }, ppts: { away: 1.4, home: 1.1 },
      parts: [{ period: 'H1', away: +(1.4 * h1).toFixed(4), home: +(1.1 * h1).toFixed(4) }, { period: 'H2', away: +(1.4 * (1 - h1)).toFixed(4), home: +(1.1 * (1 - h1)).toFixed(4) }],
      team_stats: [{ stat: 'Corners', team: 'FUL', value: 5.1 }, { stat: 'Corners', team: 'TOT', value: 4.7 }, { stat: 'Shots on Target', team: 'FUL', value: 5.0 }, { stat: 'Shots on Target', team: 'TOT', value: 4.2 }],
      team_picks: [tp('Double Chance', 'FUL or Draw', 'FUL', 66), tp('Total Goals', 'Over 1.5', 'game', 70), tp('Total Goals', 'Under 3.5', 'game', 75), tp('FUL Total Goals', 'Over 0.5', 'FUL', 74),
        tp('1st Half Total Goals', 'Over 0.5', 'game', 66), tp('Both Teams To Score', 'Yes', 'game', 52), tp('Handicap', 'TOT +1.5', 'TOT', 84), ts('Total Corners', 'Over 8.5', 'game', 'corners', 9.8, 64)],
      proj: [
        { player: 'Raul Jimenez', team: 'FUL', stats: sv({ goal: [0.38, 0, 1], sot: [1.3, 0, 3], chance: [2.6, 1, 5] }) },
        { player: 'Son Heung-min', team: 'TOT', stats: sv({ goal: [0.41, 0, 1], sot: [1.4, 0, 3], chance: [3.1, 1, 6], ast: [0.2, 0, 1] }) },
        { player: 'Bernd Leno', team: 'FUL', stats: sv({ save: [3.1, 1, 6] }) }, { player: 'Guglielmo Vicario', team: 'TOT', stats: sv({ save: [3.6, 1, 7] }) }],
      props: [pp('Bernd Leno', 'FUL', 'Saves', 2.5, 'over', 3.1, 1, 6, 62), pp('Son Heung-min', 'TOT', 'Shots', 1.5, 'over', 3.1, 1, 6, 80), pp('Son Heung-min', 'TOT', 'Shots on Target', 0.5, 'over', 1.4, 0, 3, 74),
        pp('Raul Jimenez', 'FUL', 'Anytime Goalscorer', 0.5, 'over', 0.38, 0, 1, 31)],
    };
  },
  nhl: () => ({
    sport: 'nhl', A: 'BOS', H: 'TOR', names: { a: ['BOS', 'Boston', 'Bruins'], h: ['TOR', 'Toronto', 'Maple Leafs'] }, ppts: { away: 2.9, home: 3.2 },
    parts: ['P1', 'P2', 'P3'].map(p => ({ period: p, away: +(2.9 / 3).toFixed(4), home: +(3.2 / 3).toFixed(4) })),
    team_stats: [{ stat: 'Shots on Goal', team: 'BOS', value: 30.5 }, { stat: 'Shots on Goal', team: 'TOR', value: 32 }, { stat: 'Hits', team: 'BOS', value: 22 }, { stat: 'Hits', team: 'TOR', value: 24 }],
    team_picks: [tp('Moneyline', 'TOR', 'TOR', 56), tp('Puck Line', 'BOS +1.5', 'BOS', 72), tp('Total Goals', 'Over 5.5', 'game', 60), tp('TOR Team Total', 'Over 2.5', 'TOR', 62),
      ts('Total Shots on Goal', 'Over 59.5', 'game', 'shots on goal', 62.5, 66), ts('TOR Hits', 'Over 21.5', 'TOR', 'hits', 24, 66)],
    proj: [
      { player: 'David Pastrnak', team: 'BOS', stats: sv({ goal: [0.52, 0, 2], ast: [0.55, 0, 2], pts: [1.07, 0, 3], sog: [4.1, 2, 7] }) },
      { player: 'Auston Matthews', team: 'TOR', stats: sv({ goal: [0.61, 0, 2], ast: [0.54, 0, 2], pts: [1.15, 0, 3], sog: [4.4, 2, 7] }) },
      { player: 'Jeremy Swayman', team: 'BOS', stats: sv({ 'sv/s': [28.8, 22, 36], ga: [3.2, 1, 6] }) }, { player: 'Joseph Woll', team: 'TOR', stats: sv({ 'sv/s': [27.6, 21, 35], ga: [2.9, 1, 5] }) }],
    props: [pp('Auston Matthews', 'TOR', 'Shots on Goal', 3.5, 'over', 4.4, 2, 7, 64), pp('Jeremy Swayman', 'BOS', 'Saves', 26.5, 'over', 28.8, 22, 36, 64), pp('Joseph Woll', 'TOR', 'Saves', 30.5, 'under', 27.6, 21, 35, 72),
      pp('Auston Matthews', 'TOR', 'Points', 0.5, 'over', 1.15, 0, 3, 68), pp('David Pastrnak', 'BOS', 'Shots on Goal', 3.5, 'over', 4.1, 2, 7, 58)],
  }),
  nfl: () => ({
    sport: 'nfl', A: 'KC', H: 'BUF', names: { a: ['KC', 'Kansas City', 'Chiefs'], h: ['BUF', 'Buffalo', 'Bills'] }, ppts: { away: 24.5, home: 23 },
    parts: ['Q1', 'Q2', 'Q3', 'Q4'].map(p => ({ period: p, away: 6.125, home: 5.75 })),
    team_stats: [{ stat: 'Sacks', team: 'KC', value: 2.6 }, { stat: 'Sacks', team: 'BUF', value: 2.3 }],
    team_picks: [tp('Moneyline', 'KC', 'KC', 58), tp('Spread', 'BUF +3.5', 'BUF', 62), tp('Total Points', 'Over 44.5', 'game', 60), tp('KC Team Total', 'Over 21.5', 'KC', 64),
      ts('KC Touchdowns', 'Over 1.5', 'KC', 'touchdowns', 2.74, 76), ts('Total Sacks', 'Over 3.5', 'game', 'sacks', 4.9, 70)],
    proj: [
      { player: 'Patrick Mahomes', team: 'KC', stats: sv({ pyds: [268, 220, 320], ptd: [1.9, 1, 3], ruyds: [22, 8, 40] }) },
      { player: 'Travis Kelce', team: 'KC', stats: sv({ rec: [6.1, 3, 9], reyds: [68, 40, 95], td: [0.48, 0, 1] }) },
      { player: 'Josh Allen', team: 'BUF', stats: sv({ pyds: [245, 200, 295], ruyds: [38, 20, 58], ptd: [1.7, 1, 3] }) },
      { player: 'James Cook', team: 'BUF', stats: sv({ car: [15.5, 11, 20], ruyds: [72, 45, 100], td: [0.58, 0, 2] }) }],
    props: [pp('Patrick Mahomes', 'KC', 'Passing Yards', 249.5, 'over', 268, 220, 320, 68), pp('Travis Kelce', 'KC', 'Receptions', 5.5, 'over', 6.1, 3, 9, 58), pp('Travis Kelce', 'KC', 'Receiving Yards', 59.5, 'over', 68, 40, 95, 65),
      pp('James Cook', 'BUF', 'Anytime Touchdown', 0.5, 'over', 0.58, 0, 2, 44), pp('Josh Allen', 'BUF', 'Rushing Yards', 30.5, 'over', 38, 20, 58, 69)],
  }),
  mlb: () => ({
    sport: 'mlb', A: 'NYY', H: 'BOS', names: { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] }, ppts: { away: 4.6, home: 4.3 }, parts: [],
    team_stats: [{ stat: 'Hits', team: 'NYY', value: 8.6 }, { stat: 'Hits', team: 'BOS', value: 8.3 }, { stat: 'Strikeouts', team: 'NYY', value: 9.1 }, { stat: 'Strikeouts', team: 'BOS', value: 8.4 }],
    team_picks: [tp('Moneyline', 'NYY', 'NYY', 55), tp('Run Line', 'BOS +1.5', 'BOS', 70), tp('Total Runs', 'Over 7.5', 'game', 63), tp('NYY Team Total', 'Over 3.5', 'NYY', 62),
      tp('First 5 Innings Total', 'Over 4.5', 'game', 52), ts('Total Hits', 'Over 15.5', 'game', 'hits', 16.9, 64)],
    proj: [
      { player: 'Aaron Judge', team: 'NYY', stats: sv({ 'h/ab': [1.1, 0, 3], tb: [2.0, 0, 5], hr: [0.32, 0, 1], r: [0.78, 0, 2], rbi: [0.82, 0, 3] }) },
      { player: 'Gerrit Cole', team: 'NYY', stats: sv({ k: [7.6, 5, 10], ip: ['6.0', '5.0', '7.0'], h: [5.2, 3, 8], er: [2.4, 1, 4], bb: [1.8, 0, 3] }) },
      { player: 'Rafael Devers', team: 'BOS', stats: sv({ 'h/ab': [1.05, 0, 3], tb: [1.8, 0, 4], r: [0.7, 0, 2], rbi: [0.75, 0, 2] }) }],
    props: [pp('Gerrit Cole', 'NYY', 'Strikeouts', 6.5, 'over', 7.6, 5, 10, 64), pp('Aaron Judge', 'NYY', 'Total Bases', 1.5, 'over', 2.0, 0, 5, 60), pp('Aaron Judge', 'NYY', 'Hits', 0.5, 'over', 1.1, 0, 3, 67),
      pp('Rafael Devers', 'BOS', 'RBIs', 0.5, 'over', 0.75, 0, 2, 52), pp('Aaron Judge', 'NYY', 'Runs', 0.5, 'over', 0.78, 0, 2, 54)],
  }),
};
const IDS = { a: 1, h: 2 };
/** A reading of fixture f at a moment: pre-game (the kick-off stand-in, as readingSteps prices it) or in-game at fLeft of regulation left. */
const PER_MIN = { nba: 12, nfl: 15, nhl: 20 };
function moment(f, fLeft = null, o = {}) {
  const sport = f.sport, P = { nba: 4, nfl: 4, nhl: 3, soccer: 2, mlb: 9 }[sport];
  const deep = x => JSON.parse(JSON.stringify(x));
  const pred = { projected_points: { ...f.ppts }, period_points: deep(f.parts), team_stats: deep(f.team_stats), winner: { team: f.A, win_probability: 55 }, team_picks: deep(f.team_picks), player_props: deep(f.props), player_projections: deep(f.proj) };
  if (fLeft == null && !o.game) {
    const game = { id: 7, sport, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true };
    const rec = { sport, pred, frac: 1, fracRaw: 1, names: f.names, live: null, label: `${f.A} @ ${f.H}` };
    return { sport, pred, rec, game, box: null, tb: null, per: [], liveG: false, f };
  }
  let game, per = [];
  if (o.game) ({ game, per } = o.game(f));
  else {
    const el = 1 - fLeft; let period, name, mins = null, secs = 0;
    if (sport === 'soccer') { const m = el * 90; period = m < 45 ? 1 : 2; mins = Math.floor(m); secs = Math.round((m - mins) * 60); name = period === 1 ? '1st Half' : '2nd Half'; }
    else if (sport === 'mlb') { period = Math.min(9, Math.round(el * 9 + 0.5)); name = `Top ${period}`; }
    else { const tot = el * P * PER_MIN[sport]; period = Math.min(P, Math.floor(tot / PER_MIN[sport] + 1e-9) + 1); const left = period * PER_MIN[sport] - tot; mins = Math.floor(left + 1e-9); secs = Math.round((left - mins) * 60); name = ['1st', '2nd', '3rd', '4th'][period - 1]; }
    const g0 = { id: 7, sport, status: 'inprogress', isClosed: false, period, periodName: name, timeRemainingMinutes: mins, timeRemainingSeconds: secs, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: f.A }, homeTeam: { key: f.H }, seasonType: 'regular', awayTeamScore: 0, homeTeamScore: 0 };
    const fr = S.fracLeftRaw(g0, sport), share = 1 - fr;
    let a = Math.round(f.ppts.away * share), h = Math.round(f.ppts.home * share);
    if (sport === 'mlb' && a === h && period >= 9) a += 1;
    // the parts done (each side's score spread over them by time), the part being played holds the rest
    const done = sport === 'mlb' ? period - 1 : period - 1, rowsA = [], rowsH = [];
    let ra = a, rh = h;
    for (let j = 0; j < done; j++) { const x = Math.floor(a / Math.max(1, done + (sport === 'mlb' ? 0 : 0.5)) + 0.5 * (j === 0)); const y = Math.floor(h / Math.max(1, done + 0.5)); rowsA.push(Math.min(ra, Math.max(0, x))); rowsH.push(Math.min(rh, Math.max(0, y))); ra -= rowsA[j]; rh -= rowsH[j]; }
    per = rowsA.map((x, j) => ({ label: sport === 'mlb' ? String(j + 1) : ['1st', '2nd', '3rd', '4th'][j], sequence: j + 1, awayTeamScore: x, homeTeamScore: rowsH[j] }));
    if (sport !== 'mlb') per.push({ label: ['1st', '2nd', '3rd', '4th'][done], sequence: done + 1, awayTeamScore: ra, homeTeamScore: rh });
    else per.push({ label: String(period), sequence: period, awayTeamScore: ra, homeTeamScore: rh });
    game = { ...g0, awayTeamScore: a, homeTeamScore: h };
  }
  const fr = S.fracLeftRaw(game, sport), a = game.awayTeamScore, h = game.homeTeamScore;
  // the reading at that moment: its final = the score + the pre-game rate over what's left; props and team numbers from what each had
  pred.projected_points = { away: +(a + f.ppts.away * fr).toFixed(3), home: +(h + f.ppts.home * fr).toFixed(3) };
  const tbRows = { 1: [], 2: [] }, at = {};
  for (const r of pred.team_stats) { const s = (f.names.a.includes(r.team) ? 'a' : 'h'), now = Math.floor(r.value * (1 - fr)); at[`${s}|${r.stat}`] = now; r.value = +(now + r.value * fr).toFixed(3); }
  const LAB = { Threes: '3fg', Rebounds: 'reb', Corners: 'cor', 'Shots on Target': 'sot', 'Shots on Goal': 'sog', Hits: sport === 'mlb' ? 'h/ab' : 'hits', Sacks: 'sack', Strikeouts: 'k' };
  for (const [k, v] of Object.entries(at)) { const [s, stat] = k.split('|'); tbRows[IDS[s]].push({ label: LAB[stat], value: LAB[stat] === '3fg' ? `${v}/${v * 3}` : LAB[stat] === 'h/ab' ? `${v}/${v * 4}` : String(v) }); }
  if (sport === 'nfl') for (const s of ['a', 'h']) tbRows[IDS[s]].push({ label: 'td', value: '0' });
  const tb = [1, 2].map(id => ({ teamId: id, statValues: tbRows[id] }));
  const box = [];
  for (const pl of pred.player_projections) {
    const s = f.names.a.includes(pl.team) ? 'a' : 'h', atP = {};
    for (const st of pl.stats) { const v = parseFloat(st.value); if (!Number.isFinite(v) || st.stat === 'min' || st.stat === 'ip') continue; const now = Math.floor(v * (1 - fr)), sq = Math.sqrt(fr); atP[st.stat] = String(now); st.value = String(+(now + v * fr).toFixed(3)); st.low = String(+Math.max(now, now + v * fr - (v - +st.low) * sq).toFixed(3)); st.high = String(+(now + v * fr + (+st.high - v) * sq).toFixed(3)); }
    pl.at = atP;
    box.push({ player: { displayName: pl.player }, teamId: IDS[s], statValues: Object.entries(atP).map(([label, value]) => ({ label, value })) });
  }
  for (const t of pred.player_props) { const pl = pred.player_projections.find(x => x.player === t.player); const lab = { Points: 'pts', Assists: 'ast', Threes: '3fg', Saves: sport === 'nhl' ? 'sv/s' : 'save', Shots: 'chance', 'Shots on Target': 'sot', 'Shots on Goal': 'sog', 'Passing Yards': 'pyds', Receptions: 'rec', 'Receiving Yards': 'reyds', 'Rushing Yards': 'ruyds', Strikeouts: 'k', 'Total Bases': 'tb', Hits: 'h/ab', RBIs: 'rbi', Runs: 'r', 'Anytime Goalscorer': 'goal', 'Anytime Touchdown': 'td' }[t.market];
    const now = lab && pl?.at?.[lab] != null ? +pl.at[lab] : t.market === 'Pts + Reb + Ast' ? ['pts', 'reb', 'ast'].reduce((x, l) => x + (+(pl?.at?.[l] || 0)), 0) : 0;
    const v0 = t.projection, sq = Math.sqrt(fr); t.at0 = now; t.projection = +(now + v0 * fr).toFixed(3); t.range_low = +Math.max(now, now + v0 * fr - (v0 - t.range_low) * sq).toFixed(3); t.range_high = +(now + v0 * fr + (t.range_high - v0) * sq).toFixed(3); // (a range narrows with the square root of the time left)
    if (o.lineUp !== false) { const L = parseFloat(t.line), nl = Math.floor(now + (L - 0.5) * fr) + 0.5; t.line = String(Math.max(0.5, t.pick === 'over' ? Math.max(nl, now + 0.5) : nl)); }
  }
  for (const t of pred.team_picks) {
    if (t.counts !== 'score') { const s = t.team === 'game' ? null : f.names.a.includes(t.team) ? 'a' : 'h', rows = pred.team_stats.filter(r => /^(Threes|Rebounds|Corners|Shots on Goal|Shots on Target|Hits|Sacks|Strikeouts)$/.test(r.stat) && t.counts.startsWith(r.stat.toLowerCase().slice(0, 4))); const now = rows.reduce((x, r) => x + ((s == null || (f.names.a.includes(r.team) ? 'a' : 'h') === s) ? at[`${f.names.a.includes(r.team) ? 'a' : 'h'}|${r.stat}`] || 0 : 0), 0); t.at0 = now; t.projection = +(now + t.projection * fr).toFixed(3); }
  }
  const rec = { sport, pred, frac: fr, fracRaw: fr, names: f.names, live: { away: a, home: h, period: game.periodName, pnum: +game.period, clock: `${game.timeRemainingMinutes}:${String(game.timeRemainingSeconds || 0).padStart(2, '0')}` }, label: `${f.A} @ ${f.H}` };
  return { sport, pred, rec, game, box, tb, per, liveG: true, f };
}
/** The moment's box lent to cur, as readingSteps' lendMoment does (in-game only). */
function lend(X, m) {
  Object.assign(X.cur, { liveBox: m.liveG ? m.box : null, livePeriods: m.liveG ? m.per : null, liveTeamBox: m.liveG ? m.tb : null, liveInjuries: null, game: m.liveG ? m.game : null, boxAt: Date.now(), key: `${m.sport}:7` });
}
/** A reading built the way readingSteps builds it: bets tagged, the panel's own lines, then sgpBuild. */
function build(X, m, o = {}) {
  lend(X, m);
  const { sport, pred, rec, game } = m, names = rec.names;
  const support = (t, p, a) => X.supportOf(t, p, a, rec, game, m.box);
  X.tagBets(pred, names, sport);
  let gen = null;
  if (o.gen !== false) { gen = X.genLines(pred, { sport, names, live: rec.live, T, fracRaw: rec.fracRaw, support, track: (t, p) => X.trackPick(t, p, rec, game, m.box) }); if (gen) X.tagBets(X.genPred(gen), names, sport); }
  const at = o.at ?? 1700000000000, data = { label: rec.label, ...(o.data || {}) };
  const pred0 = JSON.stringify(pred); let out = null; // (pred as it stands just before the combos: tagBets adds its bet keys first)
  const ms = require('./_cpu').cpuMs(() => { out = X.sgpBuild(pred, gen, { sport, names, T: o.T ?? T, recNow: rec, gameNow: game, data, support, kind: m.liveG ? 'live' : 'pre', liveG: m.liveG, label: rec.label, at, box: m.box, g0: o.g0 || null }); }, 1); // (1.83.5: by processor time, tests/_cpu.js)
  const saved = { ...rec, at, label: rec.label, gen, sgp: out };
  return { out, gen, saved, support, ms, pred0 };
}
  return { FX, IDS, PER_MIN, moment, lend, build, sv, tp, ts, pp };
};
