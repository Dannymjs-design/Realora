// 1.69.0 — the review's findings on the groups joined (R1–R4), each with a check that fails on the build before the fix (5dfca58):
//   R1 (the join of (c) and (f)): football's field-goal entry read a basketball team's "3-Point Field Goals Made" as field goals — never
//      followed, the problem log's "field goals are followed in football only", the same bet key as "Field Goals Made"; a team's shooting
//      percentage read as a count; "Winning Margin 1-2 Points" / "Quarter 2 Points" read as 2-pointers; the threes said "10 3-point".
//   R2 ((e) soccer, (f) football): "First Half Goalscorer" / "To Score First Half" read as the first goalscorer; a count duel's handicap
//      read only as the pick's last word ("TOT (-1.5)", "TOT −1.5", "-1.5 TOT" priced at no line) and a side's own count ("5 or more",
//      "5+", "more than 4.5") priced as a duel; "Total Field Goal Yards" / "Shortest Field Goal" counted as field goals made, with "Total
//      Field Goals Made"'s bet key; PENALTY WON RATE from the oldest 20 on file; a player named Pat read as a PAT.
//   R3 ((g), (a)): a final box of 1 + 3 named rows was "whole", so every player it left out was void before the review graded him; H+R+E
//      read only with hits first ("Runs, Hits & Errors" was the runs total); set betting settled from Claude's team alone ("2-1" may be
//      written away-first); H+R+E's runs from a box column before the game's score.
//   R4 (h1 × h2, k1, k2, j): the line switch's count at "End 4th" by playedOut while the tab counts by lbFinNow; the head's chance now with
//      the Live board off (the Winner tile then says the reading's call); "WIS -30.5" in Top picks and the pre-game Spread tile beside the
//      card's "WIS −30.5"; your bar raised made the held line "fall".
//   R5 (the review of (L1)): the path chart's worked-out NHL points priced with noEn, so the pull walked from 10:00 left (the reading's own
//      model, which the tile's head prices) was left out — a step where the worked-out path met this browser's own points.
// Run: node tests/v169r_unit.js   (RP_FILE=<another copy of the script> runs it on that one)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

// ── R1: the team counts' words ──
{
  const S = load(['countsOf', 'teamStatAlts', 'trackPick', 'cur', 'betOf', 'settings'], { settings: { minConf: 60 } });
  const c = (m, sp, k = 'other') => JSON.stringify(S.countsOf({ market: m, team: 'SAS', counts: k, pick: 'Over 9.5' }, sp));
  T('R1.1 a basketball team\'s "3-Point Field Goals Made" is its threes, never football\'s field goals (and "Three Point", "Total …" too)', () => {
    const v = ['SAS 3-Point Field Goals Made', 'Total 3-Point Field Goals Made', 'SAS Three Point Field Goals Made'].map(m => c(m, 'nba'));
    return [v.every(x => x === '[["3fg"]]'), v];
  });
  T('R1.1 (guard) "Field Goals Made" stays basketball\'s field goals, and a football side\'s its kicks', () => [c('SAS Field Goals Made', 'nba') === '[["fg"]]' && c('KC Field Goals Made', 'nfl') === '[["fg"]]', [c('SAS Field Goals Made', 'nba'), c('KC Field Goals Made', 'nfl')]]);
  const NB = { a: ['SAS', 'San Antonio Spurs', 'Spurs'], h: ['BOS', 'Boston Celtics', 'Celtics'] };
  const TB = [{ teamId: 1, statValues: sv({ fg: '30/70', '3fg': '10/30', fts: '12/15', reb: 33 }) }, { teamId: 2, statValues: sv({ fg: '32/68', '3fg': '12/33', fts: '14/18', reb: 35 }) }];
  const gm = st => ({ id: 25123, sport: 'nba', season: 2027, status: st, isClosed: st === 'final', period: st === 'final' ? 4 : 3, periodName: st === 'final' ? '4' : '3', timeRemainingMinutes: st === 'final' ? 0 : 6, timeRemainingSeconds: 0, awayTeamScore: st === 'final' ? 101 : 60, homeTeamScore: st === 'final' ? 106 : 62, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'SAS', name: 'Spurs' }, homeTeam: { key: 'BOS', name: 'Celtics' } });
  const rec = { sport: 'nba', label: 'SAS @ BOS', kind: 'pre', at: Date.now() - 3 * 3600e3, frac: 1, fracRaw: 1, names: NB, pred: { projected_points: { away: 110, home: 116 }, team_picks: [], player_props: [] } };
  const tp = (t, game) => { Object.assign(S.cur, { game, sport: 'nba', key: 'nba:25123', livePeriods: null, liveBox: [], liveTeamBox: TB, liveInjuries: [], liveStats: { gameBoxScore: { teamBoxScores: TB } } }); return S.trackPick(t, false, rec, game); };
  const t3 = { market: 'SAS 3-Point Field Goals Made', pick: 'Over 9.5', team: 'SAS', counts: 'other', projection: 11 };
  T('R1.1 …followed at the final as 10 threes ("won", "10 threes") and live, with its own bet key, never "Field Goals Made"\'s', () => {
    const f = tp(t3, gm('final')), l = tp(t3, gm('inprogress'));
    const b3 = S.betOf(t3, false, false, NB, 'nba'), bf = S.betOf({ ...t3, market: 'SAS Field Goals Made', pick: 'Over 29.5' }, false, false, NB, 'nba');
    const k3 = b3 && b3.k, kf = bf && bf.k;
    return [f && f.done === 'won' && /10 threes/.test(f.txt) && l && /10 threes so far/.test(l.txt) && k3 && kf && k3 !== kf && /3fg/.test(k3) && !/3fg/.test(kf), { f: f && `${f.done} ${f.txt}`, l: l && l.txt, k3, kf }];
  });
  T('R1.2 a team\'s shooting percentage is no count ("Team Field Goal Percentage", "SAS 3-Point Percentage")', () => [c('Team Field Goal Percentage', 'nba') === 'null' && c('SAS 3-Point Percentage', 'nba') === 'null', [c('Team Field Goal Percentage', 'nba'), c('SAS 3-Point Percentage', 'nba')]]);
  T('R1.3 a margin band, a part or a race named in points is no 2- or 3-pointer count ("Winning Margin 1-2 Points", "Quarter 2 Points", "Winning Margin 1-3 Points")', () => {
    const v = ['Winning Margin 1-2 Points', 'Quarter 2 Points', 'Winning Margin 1-3 Points'].map(m => c(m, 'nba'));
    return [v.every(x => x === 'null'), v];
  });
  T('R1.3 (guard) the 2-pointers and their tries still read ("SAS 2-Point Field Goals Made", "SAS Two Pointers Attempted"), and "SAS 3 Pointers" is threes', () => {
    const v = [c('SAS 2-Point Field Goals Made', 'ncaam'), c('SAS Two Pointers Attempted', 'nba'), c('SAS 3 Pointers', 'nba')];
    return [v[0] === '[["2pm"]]' && v[1] === '[["2pm#2"]]' && v[2] === '[["3fg"]]', v];
  });
}

// ── R2: soccer's order and count duels, football's lengths, the penalty rate, a PAT ──
{
  const S = load(['trackPick', 'betOf', 'cur', 'propValue', 'stateReadings', 'countsOf']);
  const sv2 = o => Object.entries(o).map(([label, value]) => ({ label, value }));
  const TM = [{ id: 1, key: 'FUL', name: 'Fulham' }, { id: 2, key: 'TOT', name: 'Tottenham' }], names = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] };
  const G = (a, h, period, min, more = {}) => ({ id: 77, sport: 'soccer', status: more.status || 'inprogress', isClosed: !!more.closed, period, periodName: period === 1 ? '1st Half' : '2nd Half', timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: TM[0], homeTeam: TM[1], season: 2026, ...more });
  const rec = { sport: 'soccer', at: Date.now() - 3600e3, label: 'FUL @ TOT', names, frac: 1, fracRaw: 1,
    pred: { projected_points: { away: 1.1, home: 1.5 }, period_points: [{ period: 'H1', away: 0.5, home: 0.7 }, { period: 'H2', away: 0.6, home: 0.8 }], winner: { team: 'TOT', win_probability: 50 },
      team_stats: [{ team: 'FUL', stat: 'corners', value: 4.5 }, { team: 'TOT', stat: 'corners', value: 5.5 }], player_projections: [] } };
  const pl = (id, tid, nm, pos, o) => ({ playerId: id, teamId: tid, position: pos, player: { id, firstName: nm.split(' ')[0], lastName: nm.split(' ')[1] }, statValues: sv2(o) });
  const box = (g1, g2, min = 30) => [pl(11, 1, 'Alex Iwobi', 'M', { min, goal: g1 }), pl(21, 2, 'Son Heungmin', 'F', { min, goal: g2 })];
  const tb = (cA, cH, gA = 0, gH = 0) => [{ teamId: 1, statValues: sv2({ goal: gA, cor: cA }) }, { teamId: 2, statValues: sv2({ goal: gH, cor: cH }) }];
  const R = (f1, t1, f2, t2) => [{ label: '1st', sequence: 1, awayTeamScore: f1, homeTeamScore: t1 }, { label: '2nd', sequence: 2, awayTeamScore: f2, homeTeamScore: t2 }];
  const tr = (t, prop, g, rows, bx, tbx) => { Object.assign(S.cur, { game: g, livePeriods: rows, liveBox: bx, liveTeamBox: tbx, boxAt: Date.now(), key: 'soccer:77', finalBox: null, sport: 'soccer' }); return S.trackPick(t, prop, rec, g, bx); };
  const PP = (market) => ({ player: 'Alex Iwobi', market, line: '0.5', pick: 'over', projection: 0.5, confidence: 70 });
  T('R2.1 "First Half Goalscorer" and "To Score First Half" are the 1st half\'s count: Son\'s goal at 10\' with 15 minutes of the half left settles nothing', () => {
    const v = ['First Half Goalscorer', 'To Score First Half'].map(m => tr(PP(m), true, G(0, 1, 1, 15), R(0, 1, null, null), box(0, 1), tb(1, 2, 0, 1)));
    return [v.every(r => r && !r.done && !/scored first/.test(r.txt || '')), v.map(r => r && `${r.done || r.p} ${r.txt}`)];
  });
  T('R2.1 …his only goal at 70\' (the 1st half 0-0) is no win of "First Half Goalscorer"', () => {
    const r = tr(PP('First Half Goalscorer'), true, G(1, 0, 2, 20), R(0, 0, 1, 0), box(1, 0, 70), tb(3, 3, 1, 0));
    return [!(r && r.done === 'won'), r && `${r.done || r.p} ${r.txt}`];
  });
  T('R2.1 (guard) "First Goalscorer" is still the order: Son first → "another scored first"', () => {
    const r = tr(PP('First Goalscorer'), true, G(0, 1, 1, 15), R(0, 1, null, null), box(0, 1), tb(1, 2, 0, 1));
    return [r && r.done === 'lost' && /another scored first/.test(r.txt), r && `${r.done} ${r.txt}`];
  });
  const TP = (market, pick, team, counts) => ({ market, pick, team, counts, confidence: 70, reason: 'r', projection: 5 });
  const fin = G(1, 1, 2, 0, { status: 'final', closed: true });
  T('R2.2 a corner handicap\'s line read wherever the pick writes it ("TOT (-1.5)", "TOT −1.5", "-1.5 TOT", "TOT -1.5 corners"): FUL 4 – TOT 5 is lost', () => {
    const v = ['TOT (-1.5)', 'TOT −1.5', '-1.5 TOT', 'TOT -1.5 corners'].map(pk => tr(TP('Corner Handicap', pk, 'TOT', 'corners'), false, fin, R(1, 0, 0, 1), box(1, 1, 90), tb(4, 5, 1, 1)));
    return [v.every(r => r && r.done === 'lost'), v.map(r => r && `${r.done} ${r.txt}`)];
  });
  T('R2.2 (guard) "TOT -1.5" as before: lost at 4-5, won at 3-5', () => {
    const a = tr(TP('Corner Handicap', 'TOT -1.5', 'TOT', 'corners'), false, fin, R(1, 0, 0, 1), box(1, 1, 90), tb(4, 5, 1, 1)), b = tr(TP('Corner Handicap', 'TOT -1.5', 'TOT', 'corners'), false, fin, R(1, 0, 0, 1), box(1, 1, 90), tb(3, 5, 1, 1));
    return [a && a.done === 'lost' && b && b.done === 'won', [a && a.done, b && b.done]];
  });
  T('R2.2 a handicap with no line read is left alone, never priced at a level line', () => { const r = tr(TP('Corner Handicap', 'TOT', 'TOT', 'corners'), false, fin, R(1, 0, 0, 1), box(1, 1, 90), tb(4, 5, 1, 1)); return [r == null || !r.done, r && `${r.done} ${r.txt}`]; });
  T('R2.3 a side\'s own count line ("5 or more", "5+", "More than 4.5") is no duel: FUL 6 – TOT 7 corners never says FUL lost to TOT', () => {
    const v = ['5 or more', '5+', 'More than 4.5'].map(pk => tr(TP('FUL Corners', pk, 'FUL', 'corners'), false, fin, R(1, 0, 0, 1), box(1, 1, 90), tb(6, 7, 1, 1)));
    return [v.every(r => !(r && r.done === 'lost') && !/–\s*TOT 7/.test(r?.txt || '')), v.map(r => r && `${r.done} ${r.txt}`)];
  });
  T('R2.3 (guard) "Most Corners" · TOT is still the duel: 6-7 won', () => { const r = tr(TP('Most Corners', 'TOT', 'TOT', 'corners'), false, fin, R(1, 0, 0, 1), box(1, 1, 90), tb(6, 7, 1, 1)); return [r && r.done === 'won', r && `${r.done} ${r.txt}`]; });
  // football: a length is no count
  const fN = { a: ['SEA', 'Seattle Seahawks', 'Seahawks'], h: ['SF', 'San Francisco 49ers', '49ers'] };
  const fb = [pl(13, 1, 'Jason Myers', 'K', { fg: '2/2', lng: 44, xp: '2/2', pts: 8 }), pl(23, 2, 'Jake Moody', 'K', { fg: '1/2', lng: 51, 'xp%': '100', pts: 4 }), pl(12, 1, 'Pat Freiermuth', 'TE', { rec: 5, reyds: 62, retd: 0, lng: 22, tgt: 7 })];
  const ftb = [{ teamId: 1, statValues: sv2({ fd: 14, yds: 250, td: 0 }) }, { teamId: 2, statValues: sv2({ fd: 11, yds: 230, td: 0 }) }];
  const fg = { sport: 'nfl', status: 'inprogress', period: 3, timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 17, homeTeamScore: 10, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'SEA' }, homeTeam: { key: 'SF' } };
  const frec = { sport: 'nfl', label: 'SEA @ SF', names: fN, frac: 1, fracRaw: 1, pred: { projected_points: { away: 24, home: 21 }, team_stats: [] } };
  const ftr = t => { Object.assign(S.cur, { game: fg, liveBox: fb, liveTeamBox: ftb, livePeriods: [{ name: '1st', awayTeamScore: 7, homeTeamScore: 3 }, { name: '2nd', awayTeamScore: 10, homeTeamScore: 7 }], sport: 'nfl', key: 'nfl:9' }); return S.trackPick(t, false, frec, fg, fb); };
  T('R2.4 "Total Field Goal Yards" and "Shortest Field Goal" count no field goals made (never "3 field goal so far"), even said to count field goals', () => {
    const v = [['Total Field Goal Yards', 'Over 120.5', 'other'], ['Total Field Goal Yards', 'Over 120.5', 'field goals'], ['Shortest Field Goal', 'Under 25.5', 'other']].map(([m, pk, c]) => ftr({ market: m, pick: pk, team: 'game', counts: c, confidence: 70 }));
    return [v.every(r => !r || !/field goal/.test(r.txt || '') || /longest/.test(r.txt || '')) && v.every(r => !(r && r.p === 1 && !r.done) && !(r && /so far, needs 1\d\d more/.test(r.txt || ''))), v.map(r => r && `${r.done || r.p} ${r.txt}`)];
  });
  T('R2.4 …and "Total Field Goal Yards" keeps a bet key apart from "Total Field Goals Made"', () => {
    const a = S.betOf({ market: 'Total Field Goal Yards', pick: 'Over 120.5', team: 'game', counts: 'other' }, false, false, fN, 'nfl'), b = S.betOf({ market: 'Total Field Goals Made', pick: 'Over 3.5', team: 'game', counts: 'other' }, false, false, fN, 'nfl');
    return [!a || !b || a.k !== b.k, [a && a.k, b && b.k]];
  });
  T('R2.4 (guard) "Total Field Goals Made" is still its kickers\' made field goals (3 so far)', () => { const r = ftr({ market: 'Total Field Goals Made', pick: 'Over 3.5', team: 'game', counts: 'other', confidence: 70 }); return [r && /3 field goals?(?: made)? so far/.test(r.txt), r && r.txt]; });
  T('R2.6 a player named Pat is his own line ("Pat Freiermuth Receiving Yards" 62), and a PAT still a kick', () => {
    const v = S.propValue(fb[2], 'Pat Freiermuth Receiving Yards'), x = S.propValue(fb[0], 'PATs Made'), y = S.propValue(fb[0], 'Extra Points Made');
    return [v === 62 && x === 2 && y === 2, { v, x, y }];
  });
  T('R2.5 PENALTY WON RATE reads the newest 20 on file (the pool is oldest first): 5 penalties in the newest 5 of 25 are said', () => {
    const A = 11, H = 22, Tt = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
    const game = { id: 1, sport: 'soccer', season: 2027, status: 'scheduled', dateTime: new Date().toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: Tt[A], homeTeam: Tt[H], period: 0, awayTeamScore: 0, homeTeamScore: 0 };
    const d = { game, live: false, stats: null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {} }, teamData: [{ team: Tt[A] }, { games: [] }, Tt[A], { team: Tt[H] }, { games: [] }, Tt[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] };
    const pk = sm => ({ a: 990, h: A, P: 2, rf: [0, 0], pk: sm, gl: [] });
    const L = []; S.stateReadings(d, L, { tk, sport: 'soccer', solo: false, game, pools: { pbp: [...Array.from({ length: 20 }, () => pk([])), ...Array.from({ length: 5 }, () => pk([['h', 709, 1, 30]]))] } });
    const ln = (L.join('\n').match(/\nATA in its[^\n]*/) || [''])[0];
    return [/given a penalty in 5 \(25%\)/.test(ln), ln.trim()];
  });
}

// ── R3: a whole box, H+R+E in any order, set betting by a named player, H+R+E's runs ──
{
  const S = load(['settleOf', 'trackPick', 'cur', 'countsOf', 'tnDecided'], { settings: { minConf: 60 } });
  const AW = 101, HM = 202;
  const game = { id: 9001, sport: 'ncaam', status: 'final', isClosed: true, period: 2, awayTeamId: AW, homeTeamId: HM, awayTeamScore: 70, homeTeamScore: 81, timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeam: { id: AW, key: 'AAA', name: 'Alphas' }, homeTeam: { id: HM, key: 'BBB', name: 'Bravos' } };
  let pid = 500;
  const row = (team, first, last, pts) => ({ id: ++pid * 7, sport: 'ncaam', playerId: pid, teamId: team, minutes: 25, seconds: 0, didNotPlay: false, player: { id: pid, teamId: team, firstName: first, lastName: last, displayName: `${first[0]}. ${last}` }, statValues: [{ label: 'min', value: 25 }, { label: 'pts', value: pts }] });
  const names = { a: ['AAA', 'Alphas'], h: ['BBB', 'Bravos'] };
  const PR = (player, market, line, pick) => ({ player, market, line, pick, confidence: 75, reason: 'r' });
  const saved = { sport: 'ncaam', gameId: game.id, names, label: 'AAA @ BBB', frac: 1, fracRaw: 1, at: Date.now() - 4 * 3600e3,
    pred: { player_props: [PR('Kellan Moss', 'Points', '13.5', 'over'), PR('Amari Locke', 'Points', '9.5', 'under'), PR('Silas Ardent', 'Points', '19.5', 'over')], team_picks: [], projected_points: { away: 72, home: 80 }, winner: { team: 'BBB', win_probability: 70 } } };
  const st = rows => ({ playerBoxScores: rows, gameBoxScore: { periods: [], teamBoxScores: [] } });
  const marks = r => (r?.picks || []).filter(x => /^P/.test(x.ref)).map(x => `${x.ref} ${x.done}${x.ab ? '*' : ''}`);
  T('R3.1 a final box of 1 + 3 named rows is no whole box: the players it leaves out stay open for the review, never void', () => {
    const r = S.settleOf(saved, 'ncaam', game, st([row(AW, 'Darnell', 'Quick', 18), row(HM, 'Silas', 'Ardent', 22), row(HM, 'Jalen', 'Brook', 12), row(HM, 'Odell', 'Crane', 8)]), true), m = marks(r);
    return [!m.some(x => /void/.test(x)) && m.includes('P3 won'), m];
  });
  T('R3.1 (guard) five named rows a side: a player it leaves out is void, marked absent', () => {
    const rows = [['Darnell', 'Quick'], ['Tobias', 'Wren'], ['Royce', 'Fenn'], ['Nico', 'Pell'], ['Ari', 'Vance']].map(([f, l]) => row(AW, f, l, 6)).concat([['Silas', 'Ardent'], ['Jalen', 'Brook'], ['Odell', 'Crane'], ['Mateo', 'Dunmore'], ['Ezra', 'Holt']].map(([f, l]) => row(HM, f, l, 22)));
    const m = marks(S.settleOf(saved, 'ncaam', game, st(rows), true));
    return [m.includes('P1 void*') && m.includes('P2 void*') && m.includes('P3 won'), m];
  });
  const bnm = { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] };
  const bG = { id: 1, sport: 'mlb', status: 'final', isClosed: true, awayTeamId: 1, homeTeamId: 2, period: 9, awayTeamScore: 3, homeTeamScore: 2, endTime: new Date().toISOString() };
  const btb = (r1, r2) => [{ teamId: 1, statValues: [{ label: 'h/ab', value: '9/30' }, { label: 'k', value: '5' }, ...(r1 != null ? [{ label: 'r', value: String(r1) }] : [])], hits: 9, errors: 1 }, { teamId: 2, statValues: [{ label: 'h/ab', value: '7/30' }, { label: 'k', value: '6' }, ...(r2 != null ? [{ label: 'r', value: String(r2) }] : [])], hits: 7, errors: 0 }];
  const bper = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => ({ label: String(i), sequence: i, awayTeamScore: i === 2 ? 3 : 0, homeTeamScore: i === 5 ? 2 : 0 })).concat([{ label: 'H', awayTeamScore: 9, homeTeamScore: 7 }, { label: 'E', awayTeamScore: 1, homeTeamScore: 0 }]);
  const brec = { sport: 'mlb', pred: { projected_points: { away: 4.6, home: 4.2 }, winner: { team: 'NYY', win_probability: 54 }, team_picks: [], player_props: [], period_points: [], team_stats: [], market_reads: [] }, frac: 1, fracRaw: 1, names: bnm, live: null, label: 'NYY @ BOS' };
  const btr = (m, tb) => { Object.assign(S.cur, { sport: 'mlb', game: bG, liveTeamBox: tb, livePeriods: bper, liveBox: null, preds: {} }); return S.trackPick({ market: m, pick: 'Over 20.5', confidence: 70, team: 'game' }, false, brec, bG, null); };
  T('R3.2 hits + runs + errors in any order ("Runs, Hits & Errors", "Total Runs + Hits + Errors", "R/H/E"): 22 at the final, won', () => {
    const v = ['Runs, Hits & Errors', 'Total Runs + Hits + Errors', 'R/H/E'].map(m => btr(m, btb()));
    return [v.every(r => r && r.done === 'won' && /22/.test(r.txt)), v.map(r => r && `${r.done} ${r.txt}`)];
  });
  T('R3.2 (guard) "Hits + Runs" alone is no H+R+E, and "Total Hits + Runs + Errors" still is', () => [JSON.stringify(S.countsOf({ market: 'Hits + Runs', counts: 'other' }, 'mlb')) !== '[["h+r+e"]]' && JSON.stringify(S.countsOf({ market: 'Total Hits + Runs + Errors', counts: 'other' }, 'mlb')) === '[["h+r+e"]]', S.countsOf({ market: 'Hits + Runs', counts: 'other' }, 'mlb')]);
  T('R3.4 a side\'s H+R+E counts the game\'s score for its runs, never a box column that disagrees with it (runs allowed)', () => {
    Object.assign(S.cur, { sport: 'mlb', game: bG, liveTeamBox: btb(2, 3), livePeriods: bper, liveBox: null, preds: {} });
    const r = S.trackPick({ market: 'NYY Hits + Runs + Errors', pick: 'Over 12.5', confidence: 70, team: 'NYY' }, false, brec, bG, null);
    return [r && r.done === 'won' && /13/.test(r.txt), r && `${r.done} ${r.txt}`];
  });
  const NM = { a: ['J. Away', 'Joe Away'], h: ['C. Home', 'Carl Home'] };
  const fin = { id: 1, sport: 'tennis', status: 'final', isClosed: true, period: 3, awayTeamId: 1, homeTeamId: 2, awayTeamScore: 1, homeTeamScore: 2,
    additionalInfo: { bestOf: 3, awayScoreInfo: { setScores: [[6, 4], [4, 6], [3, 6]].map(q => ({ games: q[0], isWinner: q[0] > q[1], tiebreak: null })) }, homeScoreInfo: { setScores: [[6, 4], [4, 6], [3, 6]].map(q => ({ games: q[1], isWinner: q[1] > q[0], tiebreak: null })) } } };
  T('R3.3 set betting with no player in the pick or the market ("Correct Score" · "1-2", team C. Home) is left to the review', () => { const a = S.tnDecided({ market: 'Correct Score', team: 'C. Home' }, '1-2', fin, NM), b = S.tnDecided({ market: 'Correct Score', team: 'C. Home' }, '2-1', fin, NM); return [a == null && b == null, [a, b]]; });
  T('R3.3 (guard) "Carl Home 2-1" is settled: won', () => { const v = S.tnDecided({ market: 'Set Betting' }, 'Carl Home 2-1', fin, NM); return [v === 'won', v]; });
}

// ── R4.1: the line switch's count at "End 4th" with a winner, as the tab counts ──
{
  const names = { a: ['DSU', 'Delaware St.', 'Hornets'], h: ['WIS', 'Wisconsin', 'Badgers'] };
  const S = load(['lmCount', 'lbBuild', 'lbFinNow', 'tagBets', 'cur', 'view', 'settings', 'boardOn'], { settings: { minConf: 60 } });
  const G = (a, h) => ({ id: 5, sport: 'ncaaw', status: 'inprogress', isClosed: false, period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'DSU', name: 'Hornets' }, homeTeam: { key: 'WIS', name: 'Badgers' } });
  const brow = (pid, tid, first, last, o) => ({ teamId: tid, playerId: pid, player: { id: pid, firstName: first, lastName: last }, minutes: 30, seconds: 0, didNotPlay: false, statValues: sv({ min: 30, ...o }) });
  const pp = (player, line, pick, proj, conf) => ({ player, team: 'WIS', market: 'Points', line: String(line), pick, projection: proj, range_low: proj - 6, range_high: proj + 6, confidence: conf, reason: 'r', against: 'a' });
  const rec = { at: Date.now() - 1800e3, kind: 'live', sport: 'ncaaw', names, label: 'DSU @ WIS', bar: 60, frac: 0.6, fracRaw: 0.6, live: { away: 40, home: 46, period: '2nd', pnum: 2, clock: '5:00' },
    pred: { projected_points: { away: 52, home: 80 }, team_picks: [], player_props: [pp('Ann Volker', 10.5, 'under', 8, 80), pp('Bea Stone', 5.5, 'over', 9, 80), pp('Cat Moss', 14.5, 'over', 19, 80)] } };
  S.tagBets(rec.pred, names, 'ncaaw');
  Object.assign(S.cur, { sport: 'ncaaw', key: 'ncaaw:5', gameId: 5, game: G(44, 70), gameAt: Date.now(), liveBox: [brow(11, 2, 'Ann', 'Volker', { pts: 12 }), brow(12, 2, 'Bea', 'Stone', { pts: 12 }), brow(13, 2, 'Cat', 'Moss', { pts: 12 }), brow(14, 1, 'Dee', 'Lane', { pts: 4 })], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, data: rec, preds: { pre: null, live: rec, half: null, live2: null }, phase: 'done' });
  S.view.tab = 'props';
  T('R4.1 at "End 4th" with a winner the switch\'s "Main lines" counts the board as the tab does (its won and lost lines with the open), never 0', () => {
    const B = S.lbBuild(true), tab = S.lbFinNow('ncaaw') ? B.show.length + B.hit.length + B.drop.filter(x => x.why === 'lost').length : B.show.length, n = S.lmCount(rec, 'main');
    return [tab > 0 && n === tab, { tab, n }];
  });
}

// ── R4.2: the head's chance now only with the Live board on (the Winner tile's own rule) ──
{
  const names = { a: ['DSU', 'Delaware St.', 'Hornets'], h: ['WIS', 'Wisconsin', 'Badgers'] };
  const S = load(['headHtml', 'predHtml', 'tagBets', 'cur', 'view', 'settings', 'boardOn'], { settings: { minConf: 60 } });
  const G = { id: 5, sport: 'ncaaw', status: 'inprogress', isClosed: false, period: 4, periodName: '4th', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 40, homeTeamScore: 72, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'DSU', name: 'Hornets' }, homeTeam: { key: 'WIS', name: 'Badgers' } };
  const rec = { at: Date.now() - 5400e3, kind: 'pre', sport: 'ncaaw', names, label: 'DSU @ WIS', bar: 60,
    pred: { winner: { team: 'WIS', win_probability: 80, projected_score: 'DSU 60 - WIS 70' }, projected_points: { away: 60, home: 70 }, team_picks: [{ market: 'Moneyline', pick: 'WIS', team: 'WIS', counts: 'score', confidence: 80, reason: 'r' }], player_props: [] } };
  S.tagBets(rec.pred, names, 'ncaaw');
  Object.assign(S.cur, { sport: 'ncaaw', key: 'ncaaw:5', gameId: 5, game: G, gameAt: Date.now(), liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done' });
  const head = () => txt(S.headHtml().replace(/<span class="sp">[\s\S]*$/, ''));
  T('R4.2 with the Live board on, the head leads with the chance now (k2, unchanged)', () => { S.view.lmode = undefined; S.view.tab = 'team'; S.predHtml(); const h = head(), hv = (/<b title="([^"]*)"/.exec(S.headHtml()) || [])[1] || ''; return [/\d+% now/.test(h) || (/WIS \d+%\s*$/.test(h) && /The winner's chance now/.test(hv)), [h, hv]]; }); // (1.70.7 F1: on a desktop in play the short pick, "now" in its hover
  T('R4.2 with a reading\'s own cards tapped (the board off), the head says the reading\'s call as the Winner tile does — no "now"', () => { S.view.lmode = 'pre'; S.view.tab = 'team'; const p = txt(S.predHtml()), h = head(); return [!/% now/.test(h) && /WIS 80%/.test(h) && !/WIS \d+% now/.test(p.slice(p.indexOf('Winner'), p.indexOf('Winner') + 80)), { h, tile: p.slice(p.indexOf('Winner'), p.indexOf('Winner') + 60) }]; });
  S.view.lmode = undefined;
}

// ── R4.3: one minus on one screen ──
{
  const names = { a: ['DSU', 'Delaware St.', 'Hornets'], h: ['WIS', 'Wisconsin', 'Badgers'] };
  const S = load(['topHtml', 'predHtml', 'tagBets', 'cur', 'view', 'settings'], { settings: { minConf: 60 } });
  const G = { id: 5, sport: 'ncaaw', status: 'scheduled', isClosed: false, period: 0, dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'DSU', name: 'Hornets' }, homeTeam: { key: 'WIS', name: 'Badgers' } };
  const rec = { at: Date.now() - 600e3, kind: 'pre', sport: 'ncaaw', names, label: 'DSU @ WIS', bar: 60,
    pred: { winner: { team: 'WIS', win_probability: 97, projected_score: 'DSU 45 - WIS 80' }, projected_points: { away: 45, home: 80 }, team_picks: [{ market: 'Spread', pick: 'WIS -30.5', team: 'WIS', counts: 'score', confidence: 72, reason: 'r' }], player_props: [] } };
  S.tagBets(rec.pred, names, 'ncaaw');
  Object.assign(S.cur, { sport: 'ncaaw', key: 'ncaaw:5', gameId: 5, game: G, gameAt: Date.now(), liveBox: [], data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done' });
  S.view.tab = 'team';
  T('R4.3 the pre-game Spread tile, Top picks and the card write the spread with one minus ("WIS −30.5" each time)', () => {
    const all = txt(S.predHtml()).match(/WIS [-−]30\.5/g) || [];
    return [all.length >= 3 && all.every(x => x.includes('−')), all];
  });
  T('R4.3 (guard) the pick itself, which the keys read, keeps its own "-"', () => [rec.pred.team_picks[0].pick === 'WIS -30.5', rec.pred.team_picks[0].pick]);
}

// ── R4.4: your bar moved is no fall of the held line ──
{
  const S = load(['ladHold']);
  const pc = k => ({ 148: 82, 149: 84, 150: 86, 151: 88, 152: 90, 153: 91, 154: 93 })[k] ?? (k < 148 ? 70 : 95);
  const mk = B => ({ ok: k => pc(k) >= B, pc, tighter: (a, b) => a < b, cands: (f, h) => { const r = []; for (let k = f; k < h; k++) r.push(k); return r; }, B });
  const first = B => { for (let k = 140; k < 170; k++) if (pc(k) >= B) return k; return null; };
  let t = 1e9;
  S.ladHold('g|tU', first(80), mk(80), t); S.ladHold('g|tU', first(80), mk(80), t += 5000);
  T('R4.4 the bar raised from 80 to 85 (the game unchanged): the line at the new bar named, nothing said of a fall', () => { const h = S.ladHold('g|tU', first(85), mk(85), t += 5000); return [h.k === 150 && !h.out, h]; });
  T('R4.4 (guard) at one bar a held line that falls under it is still said', () => { const pc2 = k => (k === 150 ? 83 : pc(k)); const h = S.ladHold('g|tU', 151, { ...mk(85), ok: k => pc2(k) >= 85, pc: pc2 }, t += 5000); return [h.k === 151 && h.out && h.out.k === 150, h]; });
}

// ── R5.1: the path chart's worked-out NHL point keeps the pull walk, as the head prices it ──
{
  const S = load(['cur', 'trackPick', 'spGameAt', 'nhlQuiet', 'ppFillPrice']);
  const NM = { a: ['NYR', 'Rangers'], h: ['NJD', 'Devils'] };
  const g = { id: 7, sport: 'nhl', season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, homeTeamId: 2, awayTeamId: 1, period: 3, periodName: '3', timeRemainingMinutes: 2, timeRemainingSeconds: 0, awayTeamScore: 3, homeTeamScore: 2, awayTeam: { id: 1, key: 'NYR', name: 'Rangers' }, homeTeam: { id: 2, key: 'NJD', name: 'Devils' } };
  const rec = { at: Date.now() - 3 * 3600e3, kind: 'pre', sport: 'nhl', label: 'NYR @ NJD', names: NM, frac: 1, fracRaw: 1, live: null, pred: { winner: { team: 'NJD', win_probability: 55 }, projected_points: { away: 2.8, home: 3.1 }, team_picks: [], player_props: [], period_points: [], team_stats: [], market_reads: [] } };
  Object.assign(S.cur, { sport: 'nhl', key: 'nhl:7', game: g, preds: { pre: rec }, liveBox: [], liveTeamBox: [], livePeriods: [], liveInjuries: [] });
  const t = { market: 'Total', pick: 'Under 26.5', team: 'game', counts: 'score', confidence: 50, reason: '' };
  const headAt = E => { const s = S.trackPick(t, false, rec, S.spGameAt(g, 'nhl', E, 3, 2), []); return Math.max(s.nums.have, s.nums.have + s.nums.more); };
  const fillAt = E => { const f = S.ppFillPrice({ E, a: 3, h: 2, x: E * 60, rec }, g, 'nhl'); return f && f[1]; };
  T('R5.1 NHL, P3 6:00 and NYR up 3-2 (inside the pull window): the worked-out total is the head\'s own, the pulled goalie\'s walk in it', () => { const h = headAt(54), f = fillAt(54); return [Number.isFinite(f) && Math.abs(f - h) < 0.06, { head: +h.toFixed(3), fill: f }]; });
  T('R5.1 (guard) P3 15:00, before the pull window: the same either way', () => { const h = headAt(45), f = fillAt(45); return [Number.isFinite(f) && Math.abs(f - h) < 0.06, { head: +h.toFixed(3), fill: f }]; });
}

done();
