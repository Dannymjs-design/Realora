// 1.30 — same-game combos, the model (unit "sgp model"): the random streams, the simulation's invariants on five fixtures (BOS @ DAL in
// the NBA, FUL @ TOT in soccer, an NHL, an NFL and an MLB game), its score layer against exact prices (tests/_sgp_oracle.js), every compiled
// leg's own price against the tracker's (supportOf) pre-game and at 75 / 40 / 10% left, the structure (scorers, saves, composites, the
// one-sided basketball game) and the speed of a build.
//   node tests/v130_sgp_model_unit.js            (SGP_DEBUG=1 prints every leg's two prices)
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const O = require('./_sgp_oracle');
const DEBUG = !!process.env.SGP_DEBUG;
const SRC = fs.readFileSync(path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');

const NAMES = ['sgpBuild', 'sgpSim', 'sgpSimFor', 'sgpVar', 'sgpLeg', 'sgpCombo', 'sgpJoint', 'sgpBits', 'sgpPrice', 'sgpPrep', 'sgpRow', 'sgpRefOf', 'sgpKalTxt', 'sgpLinksUsed',
  'sgpSuggest', 'sgpTie', 'sgpScore', 'sgpPlayers', 'sgpCanon', 'sgpLines', 'cyrb53', 'mulberry32', 'normInv', 'boxMuller', 'poisInv', 'gammaDraw', 'binomInv', 'quickThreshold', 'popcount32',
  'zOf', 'goalCurve', 'SGP_N', 'SGP_W', 'SGP_KGRID', 'SGP_AGREE', 'SGP_MV', 'SGP_PRIOR', 'supportOf', 'trackPick', 'tagBets', 'genLines', 'genPred', 'cur', 'fracLeftRaw', 'liveBase', 'sorted', 'xiGame', 'xiProb'];
const STORE = () => ({ settings: { minConf: 60, learn: true } });
const S = load(NAMES, STORE());
const N = S.SGP_N, T = 60;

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
  const t0 = process.hrtime.bigint();
  const out = X.sgpBuild(pred, gen, { sport, names, T: o.T ?? T, recNow: rec, gameNow: game, data, support, kind: m.liveG ? 'live' : 'pre', liveG: m.liveG, label: rec.label, at, box: m.box });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const saved = { ...rec, at, label: rec.label, gen, sgp: out };
  return { out, gen, saved, support, ms };
}
/** Every line of a reading that sgpLeg compiles, with its simulated price and the tracker's. */
function legsOf(X, m, b) {
  const sim = X.sgpSim({ ...m.rec, gen: b.gen, at: b.saved.at, label: b.saved.label }, b.out.prep), rows = [];
  const lists = [[m.pred.team_picks, false, 'T'], [m.pred.player_props, true, 'P'], [b.gen?.team || [], false, 'gT'], [b.gen?.props || [], true, 'gP']];
  for (const [L, isProp, pre] of lists) L.forEach((t, i) => {
    for (const alt of [false, true]) {
      if (alt && !(isProp ? t.alt_line : t.alt_pick)) continue;
      const row = alt ? { ...t, promoted: true } : t, leg = X.sgpLeg(row, isProp, sim.rec, { P: sim.P, parts: b.out.prep.parts });
      if (!leg) continue;
      const x = X.sgpVar(sim, leg.v); if (!x) continue;
      let st = null; try { st = X.trackPick(row, isProp, m.rec, m.game, m.box); } catch { st = null; }
      if (st?.done) continue;
      const sup = b.support(t, isProp, alt); if (sup == null) continue;
      rows.push({ ref: `${pre}${i + 1}${alt ? 'A' : ''}`, row, isProp, leg, sim: X.sgpPrice(x, leg, m.sport) * 100, sup: +sup, txt: `${isProp ? `${t.player} ${t.market} ${alt ? t.alt_line : `${t.pick} ${t.line}`}` : `${t.market}: ${alt ? t.alt_pick : t.pick}`}` });
    }
  });
  return { sim, rows };
}

(async () => {
  // ── 1. the random streams ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const r1 = S.mulberry32(S.cyrb53('seg:0', 12345)), r2 = S.mulberry32(S.cyrb53('seg:0', 12345)), a = Array.from({ length: 1000 }, () => r1()), b = Array.from({ length: 1000 }, () => r2());
    check('mulberry32 / cyrb53: one name and seed give the same stream twice', a.every((x, i) => x === b[i]) && a.every(x => x > 0 && x < 1));
    const r3 = S.mulberry32(S.cyrb53('seg:1', 12345)), c = Array.from({ length: 1000 }, () => r3());
    check('…and another name another stream', c.some((x, i) => x !== a[i]));
    const mean = a.reduce((x, y) => x + y, 0) / a.length;
    check('…uniform on (0, 1): mean ≈ 0.5', Math.abs(mean - 0.5) < 0.03, mean.toFixed(4));
    let mx = 0; for (let i = 0; i < 200; i++) { const p = 0.005 + (0.99 * i) / 199; mx = Math.max(mx, Math.abs(S.normInv(p) - S.zOf(p))); }
    check('normInv within 1e-6 of zOf at 200 points from 0.005 to 0.995', mx < 1e-6, mx);
    const rr = S.mulberry32(9); let s = 0, q = 0; for (let i = 0; i < 20000; i++) { const z = S.boxMuller(rr)[0]; s += z; q += z * z; }
    check('boxMuller: mean 0, variance 1', Math.abs(s / 20000) < 0.03 && Math.abs(q / 20000 - 1) < 0.04, [s / 20000, q / 20000]);
    const pi = S.poisInv(2.5, 0.5), bi = S.binomInv(10, 0.3, 0.5);
    check('poisInv / binomInv invert the CDF (median of Poisson 2.5 is 2, of Bin(10, .3) is 3) with a place inside the step', pi.x === 2 && pi.near > 0 && pi.near < 1 && bi.x === 3, [pi, bi]);
    const rg = S.mulberry32(3); let gm = 0; for (let i = 0; i < 20000; i++) gm += S.gammaDraw(0.7, 2, rg);
    check('gammaDraw: shape 0.7 scale 2 has mean 1.4', Math.abs(gm / 20000 - 1.4) < 0.05, gm / 20000);
    const arr = Float64Array.from({ length: 1000 }, (_, i) => (i * 7919) % 1000);
    check('quickThreshold: the k-th largest', S.quickThreshold(arr, 1) === 999 && S.quickThreshold(arr, 10) === 990 && S.quickThreshold(arr, 1000) === 0);
    check('popcount32', S.popcount32(0) === 0 && S.popcount32(0xffffffff) === 32 && S.popcount32(0x80000001) === 2);
  }

  // ── 2. invariants on the five fixtures ────────────────────────────────────────────────────────────────────────────────────────────
  const built = {};
  for (const sport of Object.keys(FX)) {
    const m = moment(FX[sport]()), b = build(S, m), out = b.out;
    built[sport] = { m, b };
    check(`${sport}: a reading's combos are made (lines ≥ 2, suggestions, nothing dropped by the guard)`, out.ok.length >= 2 && out.list.length >= 1 && out.drop.guard === 0 && out.prep && out.n === N, { ok: out.ok.length, list: out.list.length, drop: out.drop });
    if (DEBUG) console.log(sport, JSON.stringify(out.drop), out.ok.join(' '));
    const sim = S.sgpSimFor(b.saved);
    check(`${sport}: sgpSimFor holds every ok line as a leg at its frozen chance`, !!sim && out.ok.every(r => sim.legs.get(r)?.c === out.leg[r].c), out.ok.filter(r => sim?.legs.get(r)?.c !== out.leg[r].c));
    // one leg = c within 1/N
    const one = out.ok.map(r => ({ r, x: S.sgpCombo(sim, [r]) }));
    check(`${sport}: a one-leg combo is its card's chance (within 1/N)`, one.every(({ r, x }) => Math.abs(x.p - out.leg[r].c / 100) <= 1 / N), one.filter(({ r, x }) => Math.abs(x.p - out.leg[r].c / 100) > 1 / N).map(({ r }) => r));
    // adding a leg never raises it; Fréchet; order
    const rnd = S.mulberry32(77); let bad = [], fre = [], ord = [];
    for (let k = 0; k < 120; k++) {
      const pick = [...out.ok].sort(() => rnd() - 0.5).slice(0, 2 + Math.floor(rnd() * 3));
      const xs = pick.map((_, i) => S.sgpCombo(sim, pick.slice(0, i + 1)).p);
      if (xs.some((x, i) => i && x > xs[i - 1] + 1e-12)) bad.push(pick.join('+'));
      const cs = pick.map(r => out.leg[r].c / 100), lo = Math.max(0, cs.reduce((x, y) => x + y, 0) - (cs.length - 1)), hi = Math.min(...cs), p = xs[xs.length - 1];
      if (p < lo - pick.length / N || p > hi + pick.length / N) fre.push(pick.join('+'));
      const rev = S.sgpCombo(sim, [...pick].reverse());
      if (rev.p !== p || rev.c !== S.sgpCombo(sim, pick).c) ord.push(pick.join('+'));
    }
    check(`${sport}: adding a leg never raises the chance (120 random combos)`, !bad.length, bad.slice(0, 3));
    check(`${sport}: the Fréchet bounds hold (max(0, Σc − (n − 1)) ≤ together ≤ min c)`, !fre.length, fre.slice(0, 3));
    check(`${sport}: leg order doesn't matter`, !ord.length, ord.slice(0, 3));
    // nested lines on one variable: together = the smaller
    const byVar = new Map(); for (const r of out.ok) { const l = sim.legs.get(r); const k = `${l.v}|${l.dir}`; if (!byVar.has(k)) byVar.set(k, []); byVar.get(k).push(r); }
    const nest = [...byVar.values()].filter(x => x.length >= 2);
    const nestBad = nest.filter(([x, y]) => { const lx = sim.legs.get(x), ly = sim.legs.get(y), stricter = lx.dir * lx.L > ly.dir * ly.L ? x : y, other = stricter === x ? y : x; if (out.leg[stricter].c > out.leg[other].c) return false; const p = S.sgpCombo(sim, [x, y]).p; return Math.abs(p - Math.min(out.leg[x].c, out.leg[y].c) / 100) > 1 / N; });
    check(`${sport}: two lines on one variable, in order: together = the smaller (${nest.length} pairs)`, !nestBad.length, nestBad);
  }
  { // nested by construction: the moneyline and a −4.5 on the same side (BOS @ DAL) — the spread's c
    const { m, b } = built.nba, sim = S.sgpSimFor(b.saved);
    const ml = S.sgpLeg(m.pred.team_picks[0], false, sim.rec, { P: sim.P, parts: b.out.prep.parts }), sp = S.sgpLeg(m.pred.team_picks[1], false, sim.rec, { P: sim.P, parts: b.out.prep.parts });
    sim.legs.set('xML', { ...ml, c: 68 }); sim.legs.set('xSP', { ...sp, c: 62 });
    const x = S.sgpCombo(sim, ['xML', 'xSP']);
    check('BOS moneyline (68%) + BOS −4.5 (62%): together is the spread\'s 62% — one variable, the −4.5 inside the win', x.c === 62 && Math.abs(x.p - 0.62) <= 1 / N && ml.v === sp.v, [x.c, ml.v, sp.v]);
    const soc = built.soccer, ss = S.sgpSimFor(soc.b.saved), dc = S.sgpLeg(soc.m.pred.team_picks[0], false, ss.rec, { P: ss.P, parts: soc.b.out.prep.parts });
    check('soccer: "FUL or Draw" is a leg on the margin (dir +1, line −0.5)', dc && dc.v === 'sc:mar:game' && dc.dir === 1 && dc.L === -0.5, dc);
  }
  { // two loads give identical numbers; an unrelated variable leaves a combo unchanged
    const S2 = load(NAMES, STORE());
    let same = true, diff = [];
    for (const sport of Object.keys(FX)) { const b2 = build(S2, moment(FX[sport]())); const a = JSON.stringify(built[sport].b.out), c = JSON.stringify(b2.out); if (a !== c) { same = false; diff.push(sport); } }
    check('two load()s of the script give byte-identical out.sgp for all five fixtures', same, diff);
    const { m, b } = built.nba, rec = { ...m.rec, gen: b.gen, at: b.saved.at, label: b.saved.label };
    const s1 = S.sgpSim(rec, b.out.prep), s2 = S.sgpSim(rec, b.out.prep);
    for (const s of [s1, s2]) for (const r of b.out.ok) { const row = S.sgpRow(b.saved, r); s.legs.set(r, { ...S.sgpLeg(row[0], row[1], s.rec, { P: s.P, parts: b.out.prep.parts }), c: b.out.leg[r].c }); }
    const pick = b.out.list[0].legs;
    S.sgpVar(s2, 'pl:kyrie irving:ast'); S.sgpVar(s2, 'ts:h:reb'); S.sgpVar(s2, 'sc:h:2-4');
    const x1 = S.sgpCombo(s1, pick, { full: true }), x2 = S.sgpCombo(s2, pick, { full: true });
    check('simulating unrelated variables first (Irving\'s assists, DAL rebounds, DAL 2nd half) leaves a combo exactly unchanged', JSON.stringify(x1) === JSON.stringify(x2), [x1.p, x2.p]);
  }

  // ── 3. oracles ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  { // soccer: 200 random leg sets against the exact grid (NB sides, goals split into halves by the parts' weights)
    const { b } = built.soccer, sim = S.sgpSimFor(b.saved), B0 = b.out.prep.base, w = b.out.prep.parts.w;
    const G = O.soccerGrid({ ra: B0.ra, rh: B0.rh, szA: B0.szA, szH: B0.szH, pA: w.a[0], pH: w.h[0] });
    const V = k => S.sgpVar(sim, k).v, fa = V('sc:a:game'), fh = V('sc:h:game'), a1 = V('sc:a:0-1'), h1 = V('sc:h:0-1');
    const EV = [ // [name, sim(i), grid(a1, a2, h1, h2)]
      ['TOT win', i => fh[i] > fa[i], (x1, x2, y1, y2) => y1 + y2 > x1 + x2], ['FUL win', i => fa[i] > fh[i], (x1, x2, y1, y2) => x1 + x2 > y1 + y2], ['draw', i => fa[i] === fh[i], (x1, x2, y1, y2) => x1 + x2 === y1 + y2],
      ['BTTS', i => fa[i] > 0 && fh[i] > 0, (x1, x2, y1, y2) => x1 + x2 > 0 && y1 + y2 > 0], ['no BTTS', i => !(fa[i] > 0 && fh[i] > 0), (x1, x2, y1, y2) => !(x1 + x2 > 0 && y1 + y2 > 0)],
      ...[0.5, 1.5, 2.5, 3.5, 4.5].flatMap(L => [[`Over ${L}`, i => fa[i] + fh[i] > L, (x1, x2, y1, y2) => x1 + x2 + y1 + y2 > L], [`Under ${L}`, i => fa[i] + fh[i] < L, (x1, x2, y1, y2) => x1 + x2 + y1 + y2 < L]]),
      ...[0.5, 1.5].flatMap(L => [[`H1 Over ${L}`, i => a1[i] + h1[i] > L, (x1, x2, y1, y2) => x1 + y1 > L], [`H1 Under ${L}`, i => a1[i] + h1[i] < L, (x1, x2, y1, y2) => x1 + y1 < L],
        [`FUL Over ${L}`, i => fa[i] > L, (x1, x2) => x1 + x2 > L], [`TOT Over ${L}`, i => fh[i] > L, (x1, x2, y1, y2) => y1 + y2 > L], [`FUL H1 Over ${L}`, i => a1[i] > L, x1 => x1 > L]]),
      ['TOT +1.5', i => fh[i] - fa[i] > -1.5, (x1, x2, y1, y2) => y1 + y2 - x1 - x2 > -1.5], ['FUL −1.5', i => fa[i] - fh[i] > 1.5, (x1, x2, y1, y2) => x1 + x2 - y1 - y2 > 1.5]];
    const by = Object.fromEntries(EV.map(e => [e[0], e]));
    const sets = [['TOT win', 'BTTS'], ['BTTS', 'Over 2.5'], ['H1 Over 0.5', 'Over 2.5']];
    const rnd = S.mulberry32(2026); while (sets.length < 200) { const n = 2 + Math.floor(rnd() * 2), s = new Set(); while (s.size < n) s.add(EV[Math.floor(rnd() * EV.length)][0]); sets.push([...s]); }
    let worst = { z: 0 }, bad = [];
    for (const set of sets) {
      const es = set.map(n => by[n]); let k = 0; for (let i = 0; i < N; i++) if (es.every(e => e[1](i))) k++;
      const p = k / N, q = G.prob((x1, x2, y1, y2) => es.every(e => e[2](x1, x2, y1, y2))), se = Math.sqrt(Math.max(q * (1 - q), 1 / N) / N), z = Math.abs(p - q) / se;
      if (z > worst.z) worst = { z: +z.toFixed(2), set: set.join(' & '), p, q };
      if (z > 3) bad.push(`${set.join(' & ')}: ${(p * 100).toFixed(2)} vs ${(q * 100).toFixed(2)}`);
    }
    check('soccer: 200 leg sets (TOT win & BTTS, BTTS & Over 2.5, H1 Over 0.5 & Over 2.5, and random ones) within 3 standard errors of the exact grid', !bad.length, bad.length ? bad.slice(0, 4) : worst);
  }
  { // NHL: total and margin pairs against the convolution (a level end: one goal on a coin)
    const { b } = built.nhl, sim = S.sgpSimFor(b.saved), B0 = b.out.prep.base, C = O.nhlConv({ ra: B0.ra, rh: B0.rh });
    const fa = S.sgpVar(sim, 'sc:a:game').v, fh = S.sgpVar(sim, 'sc:h:game').v, bad = [];
    for (const L of [4.5, 5.5, 6.5, 7.5]) for (const mg of [-1.5, -0.5, 0.5, 1.5]) for (const dir of [1, -1]) {
      let k = 0; for (let i = 0; i < N; i++) if (dir * (fa[i] + fh[i] - L) > 0 && fh[i] - fa[i] > mg) k++;
      const p = k / N, q = C.prob((A, H) => dir * (A + H - L) > 0 && H - A > mg), z = Math.abs(p - q) / Math.sqrt(Math.max(q * (1 - q), 1 / N) / N);
      if (z > 3) bad.push(`${dir > 0 ? 'Over' : 'Under'} ${L} & TOR ${-mg > 0 ? '+' : ''}${-mg}: ${(p * 100).toFixed(2)} vs ${(q * 100).toFixed(2)}`);
    }
    check('NHL: 32 total × margin pairs within 3 standard errors of the convolution', !bad.length, bad.slice(0, 4));
  }
  { // basketball: a team total Over and the game total Over against the bivariate normal (regulation)
    const { b } = built.nba, sim = S.sgpSimFor(b.saved), B0 = b.out.prep.base, sd = b.out.prep.sd;
    const ga = S.sgpVar(sim, 'sc:a:game').g, gh = S.sgpVar(sim, 'sc:h:game').g, bad = [];
    for (const [la, lt] of [[110.5, 218.5], [116.5, 226.5], [120.5, 220.5], [105.5, 230.5]]) {
      let k = 0; for (let i = 0; i < N; i++) if (ga[i] > la && ga[i] + gh[i] > lt) k++;
      const p = k / N, q = O.hoopsJoint({ mT: B0.ra + B0.rh, mD: B0.ra - B0.rh, sT: sd.tot, sD: sd.mar, a: la, t: lt }), z = Math.abs(p - q) / Math.sqrt(Math.max(q * (1 - q), 1 / N) / N);
      if (z > 3) bad.push(`BOS Over ${la} & Over ${lt}: ${(p * 100).toFixed(2)} vs ${(q * 100).toFixed(2)}`);
    }
    check('basketball: BOS team total Over & game total Over within 3 standard errors of the bivariate normal (4 line pairs)', !bad.length, bad);
  }

  // ── 4. agreement with the tracker ─────────────────────────────────────────────────────────────────────────────────────────────────
  {
    // Tolerances (§13: 1.5 on the score, 3 on counts with non-integer projections), and the documented exceptions — each one a place where
    // the spec's structure and the tracker's one-line price differ by construction, not a drift of the simulation:
    //  - basketball team totals 5 (§4.8: the tracker's TOTAL_SD × 0.7 = 14.7 against the ≈ 12.1 its own total and margin imply);
    //  - a count's whole-number projection: not checked (propChance adds 0.69 for an Over — §4.8); the guard below must drop exactly the
    //    lines that this puts past SGP_AGREE;
    //  - the panel's own composite props ("Pts + Reb"): 4 — ownProj widens a composite's range × 1.2 (its own allowance for the parts moving
    //    together), while §4.4 makes the composite the sum of its parts, which move together through the latent loadings instead;
    //  - shots on goal / on target as a team number: 5 — §4.4 makes them goals + saves with the saves loading .35 on the shooting side's
    //    goals, which is wider than the tracker's one Poisson on the team number;
    //  - baseball runs / RBIs: 4.5 — §4.4 thins them from the side's runs rest, which is negative-binomial in the tracker's own sideDist,
    //    while propChance prices the prop as a Poisson of its own projection (an overdispersed thinning has more zeros).
    const tol = (sport, r) => {
      if (r.leg.kind === 'score') return /^sc:[ah]:/.test(r.leg.v) && sport === 'nba' ? 5 : 1.5;
      const proj = +(r.row.projection ?? NaN);
      if (Number.isFinite(proj) && Number.isInteger(proj)) return null;
      if (r.ref.startsWith('gP') && /^pl:[^:]+:[^:]*\+/.test(r.leg.v)) return 4;
      if (/^ts:[^:]+:(sot|sog)$/.test(r.leg.v)) return 5;
      if (/^pl:[^:]+:(r|rbi)$/.test(r.leg.v) && /^(mlb|ncaabb)$/.test(sport)) return 4.5;
      return 3;
    };
    for (const sport of Object.keys(FX)) for (const fl of [null, 0.75, 0.4, 0.1]) {
      const m = moment(FX[sport](), fl), b = build(S, m), { rows } = legsOf(S, m, b);
      const bad = rows.filter(r => { const t = tol(sport, r); return t != null && Math.abs(r.sim - r.sup) > t; });
      if (DEBUG) for (const r of rows) console.log(`  ${sport} ${fl ?? "pre"} ${r.ref.padEnd(5)} ${r.leg.kind.padEnd(5)} sim ${r.sim.toFixed(1).padStart(5)} tracker ${r.sup.toFixed(1).padStart(5)}  ${r.txt}  [${r.leg.v}] proj ${r.row.projection}`);
      check(`${sport} ${fl == null ? 'pre-game' : `${fl * 100}% left`}: every compiled leg (${rows.length}) within 1.5 of the tracker on the score (basketball team totals 5), 3 on counts`, rows.length >= 4 && !bad.length,
        bad.length ? bad.map(r => `${r.ref} ${r.txt}: sim ${r.sim.toFixed(1)} vs ${r.sup.toFixed(1)}`).slice(0, 5) : rows.length);
      // the guard (§4.8): it drops exactly the lines the build compiles whose gap passes SGP_AGREE — here only whole-number projections
      const shown = new Set(S.sgpLines({ ...m.rec, sport, pred: m.pred, gen: b.gen, names: m.rec.names, at: b.saved.at, label: b.saved.label }, T).map(x => x.ref));
      const over = rows.filter(r => shown.has(r.ref) && Math.abs(r.sim - r.sup) > S.SGP_AGREE[r.leg.kind === 'score' ? 'score' : 'count']);
      check(`${sport} ${fl == null ? 'pre-game' : `${fl * 100}% left`}: the build's own guard dropped exactly the shown lines past SGP_AGREE (${over.length}), each a whole-number projection`,
        b.out.drop.guard === over.length && over.every(r => tol(sport, r) == null) && over.every(r => !b.out.ok.includes(r.ref)), { drop: b.out.drop, over: over.map(r => `${r.ref} ${r.txt}: ${r.sim.toFixed(1)} vs ${r.sup.toFixed(1)}`) });
    }
    // NHL level at "End 3rd" and MLB level in the 9th
    const endStates = [
      ['nhl', f => ({ game: { id: 7, sport: 'nhl', status: 'inprogress', isClosed: false, period: 3, periodName: 'End 3rd', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: f.A }, homeTeam: { key: f.H }, seasonType: 'regular', awayTeamScore: 3, homeTeamScore: 3 }, per: [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 1, 1]].map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h })) }),
        [tp('Moneyline', 'TOR', 'TOR', 60), tp('TOR Team Total', 'Over 3.5', 'TOR', 60), tp('BOS Team Total', 'Under 3.5', 'BOS', 60)]],
      ['mlb', f => ({ game: { id: 7, sport: 'mlb', status: 'inprogress', isClosed: false, period: 9, periodName: 'Top 9th', timeRemainingMinutes: null, timeRemainingSeconds: null, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: f.A }, homeTeam: { key: f.H }, seasonType: 'regular', awayTeamScore: 4, homeTeamScore: 4 }, per: [1, 2, 3, 4, 5, 6, 7, 8].map(j => ({ label: String(j), sequence: j, awayTeamScore: j === 2 ? 2 : j === 6 ? 2 : 0, homeTeamScore: j === 4 ? 3 : j === 8 ? 1 : 0 })) }),
        [tp('Moneyline', 'BOS', 'BOS', 60), tp('Total Runs', 'Over 8.5', 'game', 60), tp('Total Runs', 'Under 9.5', 'game', 60), tp('Run Line', 'NYY +1.5', 'NYY', 60), tp('BOS Team Total', 'Over 4.5', 'BOS', 60)]],
    ];
    for (const [sport, gm, picks] of endStates) {
      const f = FX[sport](); f.team_picks = picks; f.props = []; f.team_stats = [];
      const m = moment(f, null, { game: gm }), b = build(S, m, { gen: false }), { rows } = legsOf(S, m, b);
      // MLB level in the 9th: the tracker prices the moneyline there at 1.28's plain price (the rest of the 9th, then xiPlayOn's deciding
      // inning — its own comment, "1.29 final review, round 3"), while its run line and totals read xiGame's whole-game map, which the
      // simulation draws from (one margin variable for the moneyline and the run line, §4.7). So the moneyline is held to xiGame's own
      // moneyline within 2, and to the tracker's within SGP_AGREE.score (the guard keeps it).
      const X = sport === 'mlb' ? S.xiGame(m.rec, m.game, S.liveBase(m.rec, m.game), false) : null;
      const xiML = r => (X && /^moneyline/i.test(r.row.market) ? 100 * S.xiProb(X.J, (x, y) => (r.leg.dir > 0 ? x - y : y - x) + (r.leg.dir > 0 ? m.game.awayTeamScore - m.game.homeTeamScore : m.game.homeTeamScore - m.game.awayTeamScore) > 0) : null);
      const bad = rows.filter(r => { const q = xiML(r); return q == null ? Math.abs(r.sim - r.sup) > 2 : Math.abs(r.sim - q) > 2 || Math.abs(r.sim - r.sup) > S.SGP_AGREE.score; });
      if (DEBUG) for (const r of rows) console.log(`  ${sport} end ${r.ref} sim ${r.sim.toFixed(1)} tracker ${r.sup.toFixed(1)} ${xiML(r) == null ? '' : `xiGame ${xiML(r).toFixed(1)} `}${r.txt}`);
      check(`${sport} ${sport === 'nhl' ? 'level at "End 3rd"' : 'level in the 9th'}: each leg within 2 of the tracker${sport === 'mlb' ? ' (the moneyline: of xiGame\'s own)' : ''} (${rows.length} legs, mode ${b.out.prep?.base?.mode})`, rows.length >= 2 && !bad.length && b.out.prep?.base?.mode === (sport === 'nhl' ? 'ot' : 'xi'),
        bad.length ? bad.map(r => `${r.txt}: ${r.sim.toFixed(1)} vs ${r.sup.toFixed(1)}`) : rows.map(r => `${r.txt} ${r.sim.toFixed(1)}/${r.sup.toFixed(1)}`));
    }
  }

  // ── 5. settlement (sgpFinal belongs to the grading stage) ─────────────────────────────────────────────────────────────────────────
  if (!/function sgpFinal\b/.test(SRC)) check('settlement: sgpFinal isn\'t in the script yet (the grading stage adds it) — its check against trackPick(...).done waits for it', true);
  else {
    const X = load([...NAMES, 'sgpFinal'], STORE());
    for (const sport of Object.keys(FX)) {
      const { m, b } = built[sport], sim = S.sgpSimFor(b.saved), bad = [];
      const fa = S.sgpVar(sim, 'sc:a:game').v, fh = S.sgpVar(sim, 'sc:h:game').v;
      for (let k = 0; k < 200; k++) {
        const i = (k * 163) % N, A = Math.round(fa[i]), H = Math.round(fh[i]);
        const game = { id: 7, sport, status: 'closed', isClosed: true, period: { nba: 4, nfl: 4, nhl: 3, soccer: 2, mlb: 9 }[sport], periodName: 'Final', awayTeamId: 1, homeTeamId: 2, awayTeamScore: A, homeTeamScore: H };
        for (const r of b.out.ok) { const [row, isProp] = S.sgpRow(b.saved, r); if (isProp) continue; const st = X.trackPick(row, false, m.rec, game, []), f = X.sgpFinal(b.saved, r, game, [], []); if (st?.done && f !== st.done) bad.push(`${r} ${A}-${H}`); }
      }
      check(`${sport}: sgpFinal settles every team leg as trackPick(...).done on 200 simulated finals`, !bad.length, bad.slice(0, 4));
    }
  }

  // ── 6. structure ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const { b } = built.soccer, sim = S.sgpSimFor(b.saved), L = sim.L, son = S.sgpCanon(sim.P, 'Son Heung-min'), jim = S.sgpCanon(sim.P, 'Raul Jimenez');
    const sg = S.sgpVar(sim, `pl:${son}:goal`), jg = S.sgpVar(sim, `pl:${jim}:goal`); let bad = 0, n0 = 0, any = 0;
    for (let i = 0; i < N; i++) { if (L.reg[1][i] === 0) { n0++; if (sg.v[i] > 0) bad++; } if (L.reg[0][i] === 0 && jg.v[i] > 0) bad++; if (sg.v[i] > 0) any++; }
    check('soccer: a scorer never scores in a draw where his side scores 0 (Son | TOT 0, Jimenez | FUL 0)', !!sg && !!jg && bad === 0 && n0 > 1000 && any > 1000, { bad, n0, any });
    const p = any / N, want = 1 - Math.exp(-0.41);
    check('…and Son scores about as often as his 0.41 projection says (the side\'s NB rest thinned: a little under 1 − e^−0.41)', p < want + 0.01 && p > want - 0.04, [p.toFixed(3), want.toFixed(3)]);
  }
  {
    const { b } = built.nhl, sim = S.sgpSimFor(b.saved), L = sim.L, B0 = b.out.prep.base;
    const sw = S.sgpCanon(sim.P, 'Jeremy Swayman'), wo = S.sgpCanon(sim.P, 'Joseph Woll');
    const torS = S.sgpVar(sim, 'ts:h:sot'), bosS = S.sgpVar(sim, 'ts:a:sot'), swS = S.sgpVar(sim, `pl:${sw}:sv/s`), woS = S.sgpVar(sim, `pl:${wo}:sv/s`);
    let bad = 0;
    for (let i = 0; i < N; i++) {
      if ((torS.v[i] - torS.at0) - (L.reg[1][i] - B0.h) !== swS.v[i] - swS.at0) bad++;
      if ((bosS.v[i] - bosS.at0) - (L.reg[0][i] - B0.a) !== woS.v[i] - woS.at0) bad++;
    }
    check('NHL: a goalie\'s saves = the other side\'s shots on goal − its goals, in every draw (both goalies)', !!torS && !!swS && bad === 0, bad);
    let ms = 0; for (let i = 0; i < N; i++) ms += swS.v[i]; ms /= N;
    check('…and Swayman\'s saves average his 28.8', Math.abs(ms - 28.8) < 0.3, ms.toFixed(2));
  }
  {
    const { b } = built.nba, sim = S.sgpSimFor(b.saved), t = S.sgpCanon(sim.P, 'Jayson Tatum');
    const pra = S.sgpVar(sim, `pl:${t}:pts+reb+ast`), pts = S.sgpVar(sim, `pl:${t}:pts`), reb = S.sgpVar(sim, `pl:${t}:reb`), ast = S.sgpVar(sim, `pl:${t}:ast`);
    let bad = 0; for (let i = 0; i < N; i++) if (Math.abs(pra.v[i] - (pts.v[i] + reb.v[i] + ast.v[i])) > 1e-3) bad++;
    check('basketball: PRA = PTS + REB + AST in every draw', !!pra && bad === 0, bad);
  }
  { // the one-sided game: a starter's points and his side's −12.5 (blow.p .35) — and his team total
    const m = moment(FX.nba()), b = build(S, m, { data: { model: { blow: { p: 0.35 } } }, at: 1700000000777 }), sim = S.sgpSimFor(b.saved);
    const rowOf = (market, pick) => ({ market, pick, team: 'BOS', counts: 'score', confidence: 50 });
    S.tagBets({ team_picks: [], player_props: [] }, m.rec.names, 'nba');
    const legOf = (row, isProp) => { const l = S.sgpLeg(row, isProp, sim.rec, { P: sim.P, parts: b.out.prep.parts }); return l; };
    const sp = legOf(rowOf('Spread', 'BOS -12.5'), false), tt = legOf(rowOf('BOS Team Total', 'Over 116.5'), false), pt = legOf(m.pred.player_props[0], true);
    const price = l => S.sgpPrice(S.sgpVar(sim, l.v), l, 'nba') * 100;
    sim.legs.set('xSP', { ...sp, c: Math.round(price(sp)) }); sim.legs.set('xTT', { ...tt, c: Math.round(price(tt)) }); sim.legs.set('xPT', { ...pt, c: Math.round(price(pt)) });
    const a = S.sgpCombo(sim, ['xPT', 'xSP']), c = S.sgpCombo(sim, ['xPT', 'xTT']);
    check('basketball: blow.p .35 is the share of one-sided draws', b.out.prep.blow?.p === 0.35 && Math.abs(sim.L.pB - 0.35) < 0.001 && b.out.prep.pl[S.sgpCanon(sim.P, 'Jayson Tatum')].st === 1, [b.out.prep.blow, sim.L.pB]);
    check('basketball: Tatum Over 24.5 points beside BOS −12.5 (a one-sided game, his minutes cut) has lift < 1', a.lift < 1, a);
    check('…and beside BOS Over 116.5 (his side scoring) lift > 1', c.lift > 1, c);
  }

  // ── 7. what a combo says about itself; refs; wording ──────────────────────────────────────────────────────────────────────────────
  {
    const { m, b } = built.nba, out = b.out, x = out.list[0];
    check('a suggestion carries its legs, together, multiplied, lift, weak leg, tie and the κ grid (one value a κ)', x && Array.isArray(x.legs) && x.legs.length === x.size && Number.isFinite(x.c) && Number.isFinite(x.ind) && Number.isFinite(x.lift) && x.legs.includes(x.weak) && Array.isArray(x.kg) && x.kg.length === S.SGP_KGRID.length, x);
    check('κ = 1 in the grid is the combo\'s own chance', out.list.every(z => Math.abs(z.kg[S.SGP_KGRID.indexOf(1)] - z.c) <= 0.6), out.list.map(z => [z.c, z.kg[4]]));
    check('every suggestion: together > 0, lift ≥ 1, at most 4 legs, ≤ 8 of them', out.list.length <= 8 && out.list.every(z => z.c > 0 && z.lift >= 1 && z.size >= 2 && z.size <= 4));
    const r = S.sgpRow(b.saved, 'T2A');
    check('sgpRow: T2A is Claude\'s 2nd team pick at its safer line (promoted)', r && r[0].promoted && r[0].alt_pick === 'BOS +2.5' && !r[1] && r[3] === true, r && r[0].alt_pick);
    check('sgpRow: g refs are the panel\'s own; an index past the list or a safer line that isn\'t there is null', !!S.sgpRow(b.saved, 'gT1') && S.sgpRow(b.saved, 'T99') === null && S.sgpRow(b.saved, 'T1A') === null && S.sgpRow(b.saved, 'x') === null);
    const S0 = S.sorted(m.pred.team_picks, T), row = S0.show.find(t => /Spread/.test(t.market));
    check('sgpRefOf: a shown row back to its ref (T2 / T2A when it shows its safer line)', S.sgpRefOf(row, b.saved, S0.from) === (row.promoted ? 'T2A' : 'T2') && S.sgpRefOf(m.pred.player_props[1], b.saved) === 'P2' && S.sgpRefOf({ market: 'nope' }, b.saved) === null, S.sgpRefOf(row, b.saved, S0.from));
    check('sgpLinksUsed: the learnt links a prep holds (none learnt yet)', Array.isArray(S.sgpLinksUsed(out.prep)) && S.sgpLinksUsed(out.prep).length === 0 && S.sgpLinksUsed({ links: { 'p:PTS~own': 0.5 } })[0] === 'p:PTS~own' && S.sgpLinksUsed(null).length === 0);
    const K = (t, p = false) => S.sgpKalTxt(t, p, b.saved);
    const tps = m.pred.team_picks;
    check('sgpKalTxt: "BOS to win"', K(tps[0]) === 'BOS to win', K(tps[0]));
    check('sgpKalTxt: "BOS −4.5 (wins by 5+)" with the minus sign', K(tps[1]) === 'BOS −4.5 (wins by 5+)', K(tps[1]));
    check('sgpKalTxt: "BOS +2.5 (wins, or loses by 2 or fewer)"', K({ ...tps[1], promoted: true }) === 'BOS +2.5 (wins, or loses by 2 or fewer)', K({ ...tps[1], promoted: true }));
    check('sgpKalTxt: "Over 218.5 points (219+ in all)"', K(tps[2]) === 'Over 218.5 points (219+ in all)', K(tps[2]));
    check('sgpKalTxt: "BOS Over 110.5 points (111+)"', K(tps[3]) === 'BOS Over 110.5 points (111+)', K(tps[3]));
    check('sgpKalTxt: a part of the game first — "1st half: Over 110.5 points (111+ in all)"', K(tps[4]) === '1st half: Over 110.5 points (111+ in all)', K(tps[4]));
    check('sgpKalTxt: a prop — "Jaylen Brown Under 26.5 points (26 or fewer)"', K(m.pred.player_props[3], true) === 'Jaylen Brown Under 26.5 points (26 or fewer)', K(m.pred.player_props[3], true));
    const sb = built.soccer.b.saved, st = built.soccer.m.pred.team_picks;
    check('sgpKalTxt soccer: "FUL or a draw", "Both teams to score: Yes", "TOT +1.5 (wins, or loses by 1 or fewer)"', S.sgpKalTxt(st[0], false, sb) === 'FUL or a draw' && S.sgpKalTxt(st[5], false, sb) === 'Both teams to score: Yes' && S.sgpKalTxt(st[6], false, sb) === 'TOT +1.5 (wins, or loses by 1 or fewer)',
      [S.sgpKalTxt(st[0], false, sb), S.sgpKalTxt(st[5], false, sb), S.sgpKalTxt(st[6], false, sb)]);
    check('sgpKalTxt soccer: a moneyline is "in 90 minutes"', S.sgpKalTxt({ market: 'Match Result', pick: 'TOT', team: 'TOT', counts: 'score', confidence: 40 }, false, sb) === 'TOT to win (in 90 minutes)', S.sgpKalTxt({ market: 'Match Result', pick: 'TOT', team: 'TOT', counts: 'score' }, false, sb));
  }
  { // nothing the combos read: one-on-one sports, a reading without lines
    const pred = { projected_points: { away: 1, home: 1 }, team_picks: [], player_props: [] };
    const o = S.sgpBuild(pred, null, { sport: 'nba', names: { a: ['A'], h: ['B'] }, T, recNow: { sport: 'nba', pred, frac: 1, fracRaw: 1, names: { a: ['A'], h: ['B'] }, live: null }, gameNow: null, data: {}, support: () => 50, liveG: false, label: 'A @ B', at: 1 });
    check('a reading with no line at your bar: an empty out.sgp (no prep, no list)', o.ok.length === 0 && o.list.length === 0 && o.prep === null && o.v === 1 && o.mv === S.SGP_MV, o);
  }

  // ── 8. speed ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  {
    const times = {};
    for (const sport of Object.keys(FX)) { const ms = []; for (let k = 0; k < 3; k++) ms.push(build(S, moment(FX[sport]()), { at: 1700000001000 + k }).ms); times[sport] = Math.round(Math.min(...ms)); }
    check('speed: a build (both pools and the κ grid) under 200 ms in Node, every fixture (best of three)', Object.values(times).every(t => t < 200), times);
    const { b } = built.nba; S.sgpCombo(S.sgpSimFor(b.saved), b.out.list[0].legs); // (the first tap builds the reading's simulation and that combo's draws)
    const t0 = process.hrtime.bigint(); const sim = S.sgpSimFor(b.saved); const x = S.sgpCombo(sim, b.out.list[0].legs); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    check('speed: a rebuild that hits the memo (sgpSimFor + a combo on kept draws) under 2 ms', ms < 2 && !!x, ms.toFixed(3));
  }
  done();
})();
