// 1.50 — basketball's readings the misses asked for in the report after 1.49 (v1.48.0) that nothing built yet: SECOND QUARTERS & BENCH UNITS,
// SHORT-HANDED USAGE, HOME & ROAD SCORING, FOUL TROUBLE & MINUTES, FORM BY OPPONENT LEVEL, MINUTES SWINGS, HOT SHOOTING BY SOURCE, HOT HANDS
// TONIGHT (live), SCORING TREND; the sections they deepened (ROTATION LATELY's deep-bench spikes, FOULS & FREE THROWS' trend); the asks filed
// under them. Each section's numbers are worked out by hand from made-up data shaped like Real's (the listed games carry odds fields in a
// Proxy that records any read). Plain Node, the real script through tests/_script.js.
const fs = require('fs'), path = require('path');
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/NaN|Infinity|undefined|\[object/.test(txt);
const ODDS = /spread|overunder|moneyline|odds|line$|price/i, oddsRead = new Set();
const watch = o => new Proxy(o, { get(t, k) { if (typeof k === 'string' && ODDS.test(k)) oddsRead.add(k); return t[k]; } });

// the FIX_BUILT rows this version asks for (the caller adds them to the script; until then the test puts them in a copy)
const ROWS = [
  ['hoops', 'SECOND QUARTERS & BENCH UNITS', '2ND-QUARTER (SWINGS?|MARGINS?|RUNS?) | BENCH (UNITS?|SCORING|POINTS)( (EDGE|MARGIN|MATCHUP|BATTLE))? | BENCH-UNIT (SWINGS?|MARGINS?)', 6],
  ['hoops', 'SHORT-HANDED USAGE', 'USAGE (REDISTRIBUTION|BUMP|SPIKE) | SHORT-HANDED (USAGE|SCORING|ROTATION)', 6],
  ['hoops', 'HOME & ROAD SCORING', '(ROAD|AWAY|HOME) (OFFEN[SC]E|SCORING|DEFEN[SC]E)( SPLITS?)? | (TEAM )?HOME/AWAY (SCORING|OFFEN[SC]E)( SPLITS?)?', 6],
  ['hoops', 'FOUL TROUBLE & MINUTES', 'FOUL TROUBLE (LOAD|MINUTES) | MINUTES (PROJECTION )?BY FOUL TROUBLE | FOUL-TROUBLE (MINUTES|LOAD|SHARE-OUT)', 6],
  ['hoops', 'FORM BY OPPONENT LEVEL', '(RECENT )?FORM VS (OPPONENT|OPPOSITION) (LEVEL|STRENGTH|QUALITY) | RESULTS VS (PEERS|OPPONENT (LEVEL|STRENGTH))', 6],
  ['hoops', 'MINUTES SWINGS', 'MINUTES (VOLATILITY|VARIANCE|SWINGS?|FLOOR|DIPS?)', 6],
  ['hoops', 'HOT SHOOTING BY SOURCE', 'SHOT-QUALITY (PERSISTENCE|CARRY) | (RIM|PAINT|FT|FREE-THROW) PRESSURE( PERSISTENCE)? | HOT-SHOOTING SOURCE', 6],
  ['hoops', 'HOT HANDS TONIGHT', '(LIVE )?HOT-HAND (LOAD|PACE) | STAR (USAGE|SCORING) ON PACE | LIVE PACE VS (SEASON )?HIT RATE', 6],
  ['hoops', 'SCORING TREND', 'RECENT (SCORING )?TRENDS? | (SCORING|POINTS) TRENDS? | FALLING SCORING', 6],
  ['hoops', 'DEFENSE VS POSITION', 'DOUBLE-TEAM (PASSING|ASSISTS?) | ASSISTS? VS (HELP|DOUBLE TEAMS?)', 0],
  ['hoops', 'ROTATION LATELY', 'ROTATION SURPRISES? | DEEP-BENCH (MINUTES|SPIKES?)', 5],
  ['hoops', 'FOULS & FREE THROWS FOR AND AGAINST', 'FOUL TRENDS? | FOULS (PER GAME )?TRENDS?', 3],
  ['hoops', 'SECOND HALF AFTER THE FIRST', '1ST-TO-2ND HALF PACE SHIFT | HALF-TO-HALF PACE( SHIFT)?', 3],
];
const FILE = path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'), MAP_AT = '  ].map(([inS, to, asked, since = 1]) => {';
const integrated = SRC.includes("'HOT HANDS TONIGHT', '"); // (once the rows are in the script, the script's own table is checked)
const withRows = integrated ? SRC : SRC.replace(MAP_AT, ROWS.map(r => `    ${JSON.stringify(r).replace(/"/g, "'").replace(/,/g, ', ')},\n`).join('') + MAP_AT);

const S = load(['askedReadings', 'READING_SYSTEM', 'FIX_BUILT_V', 'fixCover', 'readingKey', 'diag'], {}, { src: withRows });
const S0 = load(['fixCover', 'readingKey'], {}); // the script as it is (without the rows, before they are integrated)
const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
const metaRow = (id, t, home, us, them, ago, sport, opp = 900 + id, o = {}) => watch({ id, sport, season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : opp, awayTeamId: home ? opp : t,
  homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? { ...T[t], ...(o.conf ? { conference: o.conf } : {}) } : { id: opp, key: 'O' + opp, ...(o.oconf ? { conference: o.oconf } : {}) },
  awayTeam: home ? { id: opp, key: 'O' + opp, ...(o.oconf ? { conference: o.oconf } : {}) } : { ...T[t], ...(o.conf ? { conference: o.conf } : {}) }, pointSpread: -6.5, overUnder: 221.5, awayMoneyline: 150, homeMoneyline: -170 });
const mkD = (sport, o = {}) => { const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
  const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: o.periodName ?? '',
    timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: o.trs ?? 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
  return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: o.key || [], feeds: o.feeds || [], players: { players: o.players || [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
    teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] }; };
const asked = d => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools: {} }); return L.join('\n'); };
const crashed = () => Object.values(S.diag.items || {}).filter(it => /crashed/i.test(it.kind)).map(it => it.detail);
// a basketball timeline in flowSummary's shape from each side's points in the 16 steps of regulation, and quarters → 16 steps
const tlOf = (id, tid, home, mine, theirs, ago, o = {}) => { const cm = [[0, 0]]; for (let k = 0; k < 16; k++) cm.push([cm[k][0] + mine[k], cm[k][1] + theirs[k]]);
  const tl = cm.map(x => (home ? [x[1], x[0]] : [x[0], x[1]])); return { a: home ? o.opp ?? 900 + id : tid, h: home ? tid : o.opp ?? 900 + id, t: days(ago), lab: ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => tl[k]), fin: tl[16], tl, fv: 1 }; };
const q4 = parts => { const s = parts.flatMap(([f, a]) => [0, 1, 2, 3].map(() => [f / 4, a / 4])); return [s.map(x => x[0]), s.map(x => x[1])]; };

// ---------------------------------------------------------------- ATA's last 8 games read in full (g1 newest), the made-up roster
// Star G, Wing F, Big C, Fwd F, Two G start; Big and Fwd are out of g1–g2 (Sixth and Backup start then); Big has 5 fouls in g3–g4 (22 min,
// Backup 18 off the bench); Two plays 12 min in g5, a 20-point loss; Deep (3 min a game) plays 20 in g1; Fwd's points fall 14 → 6
const ROSTER = [[101, 'Star', 'G'], [102, 'Wing', 'F'], [103, 'Big', 'C'], [104, 'Fwd', 'F'], [105, 'Two', 'G'], [106, 'Sixth', 'G'], [107, 'Seventh', 'F'], [108, 'Backup', 'C'], [109, 'Deep', 'G'], [110, 'Tenth', 'F']];
const LINE = { // [min, pts, fg, pf, started] per game g1…g8 (null: not in the box)
  101: g => (g <= 2 ? [36, 30, '12/20', 2, 1] : [32, 20, '8/15', 2, 1]),
  102: g => (g <= 2 ? [34, 18, '7/14', 2, 1] : [32, 16, '6/13', 2, 1]),
  103: g => (g <= 2 ? null : g <= 4 ? [22, 14, '6/10', 5, 1] : [30, 14, '6/10', 2, 1]),
  104: g => (g <= 2 ? null : [30, [6, 8, 10, 14, 14, 14][g - 3], `${[3, 4, 5, 7, 7, 7][g - 3]}/10`, 2, 1]),
  105: g => [g === 5 ? 12 : 30, 12, '6/10', 2, 1],
  106: g => [10, 4, '2/4', 1, g <= 2 ? 1 : 0],
  107: g => [12, 5, '2/5', 1, 0],
  108: g => (g <= 2 ? [16, 8, '4/8', 3, 1] : g <= 4 ? [18, 6, '3/6', 3, 0] : null),
  109: g => (g === 1 ? [20, 9, '4/8', 0, 0] : [3, 0, '0/1', 0, 0]),
  110: g => [5, 2, '1/2', 1, 0],
};
const RES = [[true, 100, 90], [false, 95, 105], [true, 110, 100], [false, 100, 95], [true, 90, 110], [false, 105, 100], [true, 98, 102], [false, 101, 99]]; // [home, us, them] g1…g8
const deepA = {}, metasA = [];
for (let g = 1; g <= 8; g++) {
  const id = 300 + g, opp = 900 + id, rows = [];
  for (const [pid, nm, pos] of ROSTER) { const l = LINE[pid](g); if (l) rows.push({ teamId: A, playerId: pid, player: { id: pid, firstName: 'P', lastName: nm }, position: pos, started: l[4], statValues: sv({ min: l[0], pts: l[1], fg: l[2], '3fg': '0/0', fts: '0/0', reb: 3, ast: 2, pf: l[3] }) }); }
  for (let k = 0; k < 8; k++) rows.push({ teamId: opp, playerId: 5000 + 10 * g + k, player: { id: 5000 + 10 * g + k, firstName: 'O', lastName: 'p' + k }, position: 'F', started: k < 5 ? 1 : 0, statValues: sv(k < 5 ? { min: 30, pts: 15, fg: '6/12', pf: 2 } : { min: 15, pts: 5, fg: '2/5', pf: 2 }) });
  deepA[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ fg: '35/80', '3fg': '10/30', fts: '15/20', reb: 40 }) }, { teamId: opp, statValues: sv({ fg: '35/80', '3fg': '10/30', fts: g <= 2 ? '22/30' : '15/20', reb: 40 }) }] }, playerBoxScores: rows, metadata: {} };
  metasA.push(metaRow(id, A, RES[g - 1][0], RES[g - 1][1], RES[g - 1][2], g, 'nba'));
}
const OUT_NOW = [{ id: 103, teamId: A, firstName: 'P', lastName: 'Big', injuryStatus: 'Out' }, { id: 104, teamId: A, firstName: 'P', lastName: 'Fwd', injuryStatus: 'Doubtful' }];

(async () => {
  // ===================================================================== the games read in full
  oddsRead.clear();
  const pre = asked(mkD('nba', { deep: deepA, metas: metasA, players: OUT_NOW }));
  {
    const su = sec(pre, 'SHORT-HANDED USAGE');
    // regulars: Star, Wing, Big, Fwd, Two (Backup's 4 games at 15+ average 17) · 2+ out in g1–g2 (Big, Fwd), none in g3–g8 · team points
    // g1 88, g2 79 → 83.5; g3 85, g4 87, g5 83, g6–g8 87 → 86.0 · Star 30 on 20 in 36' / 20 on 15 in 32' — per 36 30, 20 / 22.5, 16.875
    check('SHORT-HANDED USAGE (ATA): 5 regulars · 2+ out (2) / none out (6) — team points 83.5 / 86.0',
      /ATA \(last 8 read in full; 5 regulars — 15\+ minutes in 4\+ of them, 20\+ a game then\): 2\+ of them out \(2\) \/ none out \(6\) — team points 83\.5 \/ 86\.0/.test(su), su.slice(0, 400));
    check('…Star first: 30.0 points on 20.0 shots in 36.0\' / 20.0 on 15.0 in 32.0\' — per 36 30.0 points, 20.0 shots / 22.5, 16.9, then Wing, Two',
      /\n {2}P Star \(G\) 30\.0 points on 20\.0 shots in 36\.0' \/ 20\.0 on 15\.0 in 32\.0' — per 36 30\.0 points, 20\.0 shots \/ 22\.5, 16\.9 · P Wing 18\.0 points on 14\.0 shots in 34\.0' \/ 16\.0 on 13\.0 in 32\.0' — per 36 19\.1 points, 14\.8 shots \/ 18\.0, 14\.6 · P Two \(G\) 12\.0 points on 10\.0 shots in 30\.0' \/ 12\.0 on 10\.0 in 27\.0' — per 36 14\.4 points, 12\.0 shots \/ 16\.0, 13\.3\n/.test(su), su);
    check('…the ones listed out tonight are no row of their own, and the TONIGHT line names them', !/· P Big|· P Fwd/.test(su) && /TONIGHT listed out: P Big \(Out\), P Fwd \(Doubtful\) — the 2\+-out rows apply/.test(su), su.slice(-200));
    check('…clean', clean(su), su);

    const ms = sec(pre, 'MINUTES SWINGS');
    // Two: 30 in 7 games, 12 in g5 (a 20-point loss) → 27.75 a game, sd √35.4375 = 5.95, under 60% (16.65 → 17) in 1/8, the last 6: 1/6
    check('MINUTES SWINGS (ATA): Two 27.8 min a game (sd 6.0, low 12) — under 60% of it (17) in 1/8, the last 6: 1/6 (12\' — lost by 15+)',
      /ATA \(last 8 read in full; regulars — 6\+ games played, 15\+ minutes a game\):\n {2}P Two 27\.8 min a game \(sd 6\.0, low 12\) — under 60% of it \(17\) in 1\/8, the last 6: 1\/6 \(12' — lost by 15\+\)/.test(ms), ms);
    check('…a regular whose minutes hold (Star 36/32, sd 1.7) is no row', !/P Star/.test(ms) && clean(ms), ms);

    const ft = sec(pre, 'FOUL TROUBLE & MINUTES');
    // Big 5 fouls in g3, g4 (22 min; his usual without trouble 30, g5–g8) · the games to compare: every regular on and no starter in trouble
    // = g5–g8 (g1–g2 lack Big and Fwd) → Backup 18 against 0, Two 30 against (12 + 30 + 30 + 30) / 4 = 25.5; nobody else moves 3+
    check('FOUL TROUBLE & MINUTES (ATA): a starter with 5+ fouls in 2 (P Big 5, P Big 5) — 22.0 against his usual 30.0',
      /ATA \(last 8 read in full\): a starter with 5\+ fouls in 2 of them \(2 times: P Big 5, P Big 5\) — his minutes then 22\.0 against his usual 30\.0/.test(ft), ft.slice(0, 300));
    check('…the minutes went to Backup 18.0 (0.0), Two 30.0 (25.5) — against the 4 games with every regular on',
      /the minutes went to \(the 2 of them with every regular on, against the 4 with every regular on and no starter in foul trouble; a game he missed counts 0\): P Backup 18\.0 \(0\.0\), P Two 30\.0 \(25\.5\)$/m.test(ft), ft);
    check('…gave up 30+ free-throw tries in 2/8 (won 1), 22.5 a game · drew 30+ itself in 0', /\n {2}gave up 30\+ free-throw tries in 2\/8 \(won 1\), 22\.5 a game · drew 30\+ itself in 0/.test(ft) && clean(ft), ft.slice(-200));

    const st = sec(pre, 'SCORING TREND');
    // Star: 30, 30 against 20 × 6 · Fwd (g3–g8): 6, 8 against 10, 14, 14, 14 — each of 6, 8, 10 under the average of the games before it
    check('SCORING TREND (ATA): Star (G) his last 2 30.0 on 20.0 shots in 36.0\' · the 6 before 20.0 on 15.0 in 32.0\'',
      /\n {2}P Star \(G\): his last 2 30\.0 points on 20\.0 shots in 36\.0' · the 6 before 20\.0 on 15\.0 in 32\.0' · newest first 30, 30, 20, 20, 20\n/.test(st), st);
    check('…Fwd falling: 7.0 against 13.0 — each of his last 3 under his average before it',
      /\n {2}P Fwd: his last 2 7\.0 points on 10\.0 shots in 30\.0' · the 4 before 13\.0 on 10\.0 in 30\.0' · newest first 6, 8, 10, 14, 14 — falling: each of his last 3 under his average before it/.test(st), st);
    check('…a steady regular (Two, Wing — 18 against 16) is no row; clean', !/P Two|P Wing/.test(st) && clean(st), st);

    const sq = sec(pre, 'SECOND QUARTERS & BENCH UNITS');
    // ATA's bench: g1 Seventh 5 + Deep 9 + Tenth 2 = 16 (37 min), g2 7 (20), g3–g4 17 (48), g5–g8 11 (30) → 101 / 8 = 12.6 in 273 / 8 = 34.1;
    // the other side's bench 15 every game → -2.4
    check('SECOND QUARTERS & BENCH UNITS (ATA): its bench 12.6 points a game in 34.1 minutes, the other side\'s 15.0 (-2.4)',
      /ATA — bench \(last 8 read in full; the bench is everyone but the five who started — Real's marks, else the top five by minutes\): its bench 12\.6 points a game in 34\.1 minutes, the other side's 15\.0 \(-2\.4\)/.test(sq) && clean(sq), sq);

    const rl = sec(pre, 'ROTATION LATELY');
    // Deep: 20 min in g1, 3 in each of the 7 others · that game Fwd (usual (0 + 30 × 6) / 7 = 25.7) and Big ((0 + 22 + 22 + 30 × 4) / 7 = 23.4) were out ·
    // Backup's 18 in g3 and g4 (Big's foul trouble) against (16 + 16 + 18) / 7 = 7.1 — spikes too; Big's 22 then is no fall against (0 + 0 + 22 + 120) / 7 = 20.3
    check('ROTATION LATELY (deepened): deep-bench spikes in 3 of the last 5 — Deep 20 min in the last game (usual 3.0) — that game Fwd out (25.7), Big out (23.4) · Backup 18 min 3 and 4 games ago (usual 7.1)',
      /a deep-bench spike in the last 5 \(a player usually under 10 minutes, then 18\+ — in 3 of them\): P Deep 20 min in the last game \(usual 3\.0\) — that game P Fwd out \(usual 25\.7\), P Big out \(usual 23\.4\) · P Backup 18 min 3 games ago \(usual 7\.1\) · P Backup 18 min 4 games ago \(usual 7\.1\)\n/.test(rl), rl);
    check('…its heading says so', /a deep-bench player's sudden minutes in the last 5 and whose minutes he took/.test(rl) && clean(rl), rl.slice(0, 600));

    const fl = sec(pre, 'FOULS & FREE THROWS FOR AND AGAINST');
    // its fouls: g1–g2 12, g3–g4 19, g5–g8 13 → the last 5 (12, 12, 19, 19, 13) 15.0, the 3 before 13.0; drawn 16 every game; the game 31.0 / 29.0
    check('FOULS & FREE THROWS (deepened): the trend — its fouls in the last 5 15.0 against 13.0 in the 3 before (drawn 16.0 against 16.0), the game\'s total 31.0 against 29.0',
      /\n {2}the trend — its fouls in the last 5 15\.0 against 13\.0 in the 3 before \(drawn 16\.0 against 16\.0\), the game's total 31\.0 against 29\.0/.test(fl) && /the game's total fouls and their trend over the last 5/.test(fl), fl);
    check('the games read in full: no odds field read, nothing crashed, clean', oddsRead.size === 0 && !crashed().length && clean(pre), [...oddsRead, ...crashed()]);
  }

  // ===================================================================== SECOND QUARTERS & BENCH UNITS — the quarters (LEC, minute by minute)
  {
    const sums = {}, per = { [A]: [], [H]: [] }, add = (id, parts, ago) => { const [m, t] = q4(parts); sums[id] = tlOf(id, H, true, m, t, ago); per[H].push(String(id)); };
    for (const i of [1, 2, 3]) add(400 + i, [[25, 25], [30, 20], [25, 25], [25, 25]], i);
    for (const i of [4, 5]) add(400 + i, [[30, 20], [18, 28], [25, 25], [25, 25]], i);
    for (const i of [6, 7]) add(400 + i, [[25, 25], [25, 25], [25, 25], [25, 25]], i);
    add(408, [[25, 25], [27, 25], [25, 25], [25, 25]], 8);
    const lg = {}; for (let i = 0; i < 60; i++) { const id = 2000 + i, [m, t] = q4(i < 20 ? [[25, 25], [30, 20], [25, 25], [25, 25]] : [[25, 25], [25, 25], [25, 25], [25, 25]]); lg[id] = tlOf(id, 3000 + i, true, m, t, 1, { opp: 4000 + i }); }
    const sq = sec(asked(mkD('nba', { flow: { sched: {}, perTeam: per, sums: { ...sums, ...lg } } })), 'SECOND QUARTERS & BENCH UNITS');
    // the 2nd quarter: +10 × 3, -10 × 2, 0 × 2, +2 → won by 8+ in 3, lost in 2, +12 / 8 = +1.5 · 8+ either way: the 1st 2 (g4, g5), the 2nd 5 · led at the half after all 3
    check('SECOND QUARTERS (LEC): the 2nd quarter won by 8+ in 3, lost by 8+ in 2, +1.5 a game · part by part 1st 2, 2nd 5, 3rd 0, 4th 0 · led at the half in 3/3',
      /LEC \(last 8 minute by minute\): the 2nd quarter won by 8\+ in 3, lost by 8\+ in 2, \+1\.5 a game · 8\+ either way, part by part: 1st 2, 2nd 5, 3rd 0, 4th 0 · after winning the 2nd quarter by 8\+ it led at the half in 3\/3/.test(sq), sq);
    // the league: 68 games, 5 + 20 with a 2nd quarter of 8+ (37%), its winner ahead at the half in 3 + 20 = 23 (92%) · the 1st 2 (3%)
    check('…the league: All NBA games on file (68): the 2nd quarter won by 8+ by either side in 37% — its winner led at the half in 92% of those · 1st 3%, 2nd 37%, 3rd 0%, 4th 0%',
      /All NBA games on file \(68\): the 2nd quarter won by 8\+ by either side in 37% — its winner led at the half in 92% of those · 8\+ either way: 1st 3%, 2nd 37%, 3rd 0%, 4th 0%/.test(sq) && clean(sq), sq);
    // men's college: 10-minute stretches (its timelines' marks are the halves; the 10-minute points are the 4th and 12th of 16 steps)
    const halves = Object.fromEntries(Object.entries(sums).map(([id, s]) => [id, { ...s, lab: ['H1', 'H2'], cum: [s.tl[0], s.tl[8], s.tl[16]] }]));
    const nc = sec(asked(mkD('ncaam', { flow: { sched: {}, perTeam: per, sums: halves } })), 'SECOND QUARTERS & BENCH UNITS');
    check('…men\'s college reads the 2nd 10 minutes', /LEC \(last 8 minute by minute\): the 2nd 10 minutes won by 8\+ in 3, lost by 8\+ in 2, \+1\.5 a game · 8\+ either way, part by part: minutes 0–10 2, 10–20 5, 20–30 0, 30–40 0 · after winning the 2nd 10 minutes by 8\+ it led at the half in 3\/3/.test(nc), nc.slice(0, 900));
    // a men's college timeline built from the halves' scores (coarse) has no 10-minute point: no quarter rows
    const coarse = Object.fromEntries(Object.entries(halves).map(([id, s]) => [id, { ...s, coarse: true }]));
    check('…a coarse men\'s college timeline gives no quarter rows', !/minute by minute\): the 2nd 10/.test(sec(asked(mkD('ncaam', { flow: { sched: {}, perTeam: per, sums: coarse } })), 'SECOND QUARTERS & BENCH UNITS')));
    // live: tonight's 2nd quarter from Real's period rows, and the benches so far
    const rows = t => [0, 1, 2, 3, 4, 5, 6].map(k => ({ teamId: t, playerId: t * 100 + k, player: { id: t * 100 + k, firstName: 'L', lastName: String(k) }, started: k < 5 ? 1 : 0, statValues: sv({ min: 14, pts: k < 5 ? 6 : 4 }) }));
    const lv = sec(asked(mkD('nba', { live: true, period: 3, periodName: '3rd', trm: 8, score: [60, 58], flow: { sched: {}, perTeam: per, sums }, stats: { gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 28, homeTeamScore: 30 }, { label: '2nd', awayTeamScore: 32, homeTeamScore: 22 }], teamBoxScores: [] }, playerBoxScores: rows(A).concat(rows(H)) } })), 'SECOND QUARTERS & BENCH UNITS');
    check('…live: TONIGHT (28.0 of 48 min): the 2nd quarter ATA 32-22 LEC · bench points so far ATA 8, LEC 8', /TONIGHT \(28\.0 of 48 min\): the 2nd quarter ATA 32-22 LEC · bench points so far ATA 8, LEC 8/.test(lv), lv.slice(-200));
    // (review) Real's period rows may come newest first: the 2nd quarter is read by its label, never by its place
    const nf = sec(asked(mkD('nba', { live: true, period: 4, periodName: '4th', trm: 8, score: [82, 76], flow: { sched: {}, perTeam: per, sums }, stats: { gameBoxScore: { periods: [{ label: '4th', awayTeamScore: 2, homeTeamScore: 6 }, { label: '3rd', awayTeamScore: 20, homeTeamScore: 18 }, { label: '2nd', awayTeamScore: 32, homeTeamScore: 22 }, { label: '1st', awayTeamScore: 28, homeTeamScore: 30 }], teamBoxScores: [] }, playerBoxScores: [] } })), 'SECOND QUARTERS & BENCH UNITS');
    check('…(review) the period rows newest first: still the 2nd quarter ATA 32-22 LEC (never the row in 2nd place, the 3rd)', /TONIGHT \(40\.0 of 48 min\): the 2nd quarter ATA 32-22 LEC$/m.test(nf), nf.slice(-120));
  }

  // ===================================================================== HOME & ROAD SCORING
  {
    const metas = [];
    for (let i = 0; i < 10; i++) metas.push(metaRow(500 + i, A, true, 110, 100, 2 * i + 1, 'nba'));
    for (let i = 0; i < 10; i++) metas.push(metaRow(520 + i, A, false, i < 5 ? 101 : 95, i < 5 ? 95 : 105, 2 * i + 2, 'nba'));
    for (let i = 0; i < 10; i++) metas.push(metaRow(540 + i, H, true, 105, 95, 2 * i + 1, 'nba'));
    for (let i = 0; i < 10; i++) metas.push(metaRow(560 + i, H, false, i < 5 ? 102 : 98, i < 5 ? 98 : 102, 2 * i + 2, 'nba'));
    const lg = {}; for (let i = 0; i < 40; i++) lg[7000 + i] = { a: 7100 + i, h: 7200 + i, t: days(1), fin: [100, 104], tl: [[0, 0]], fv: 1 };
    oddsRead.clear();
    const hr = sec(asked(mkD('nba', { metas, flow: { sched: {}, perTeam: {}, sums: lg } })), 'HOME & ROAD SCORING');
    // ATA away: 5 × 101-95, 5 × 95-105 → 98.0 / 100.0, the game 198.0, -2.0 · LEC away: 5 × 102-98, 5 × 98-102 → 100.0 / 100.0
    check('HOME & ROAD SCORING (ATA): at home (10) 10-0, scored 110.0, allowed 100.0 (the game 210.0, +10.0) · away (10) 5-5, scored 98.0, allowed 100.0 (the game 198.0, -2.0) · -12.0 scored, +0.0 allowed — away tonight',
      /ATA \(last 20, home and away as Real lists them\): at home \(10\) 10-0, scored 110\.0, allowed 100\.0 \(the game 210\.0, \+10\.0\) · away \(10\) 5-5, scored 98\.0, allowed 100\.0 \(the game 198\.0, -2\.0\) · away against home -12\.0 scored, \+0\.0 allowed — away tonight/.test(hr), hr);
    check('…LEC at home tonight: 105.0 / 95.0 at home, 100.0 / 100.0 away', /LEC \(last 20, home and away as Real lists them\): at home \(10\) 10-0, scored 105\.0, allowed 95\.0 \(the game 200\.0, \+10\.0\) · away \(10\) 5-5, scored 100\.0, allowed 100\.0 \(the game 200\.0, \+0\.0\) · away against home -5\.0 scored, \+5\.0 allowed — at home tonight/.test(hr), hr);
    // ATA ≈ (98 + 95) / 2 = 96.5 · LEC ≈ (105 + 100) / 2 = 102.5 · 199.0
    check('…MATCHUP at tonight\'s venue: ATA ≈ 96.5, LEC ≈ 102.5, the game ≈ 199.0', /MATCHUP at tonight's venue: ATA ≈ \(its 98\.0 away \+ LEC allows 95\.0 at home\) \/ 2 = 96\.5 · LEC ≈ \(its 105\.0 at home \+ ATA allows 100\.0 away\) \/ 2 = 102\.5 · the game ≈ 199\.0/.test(hr), hr);
    check('…the league: All NBA games on file (40): home sides 104.0, away sides 100.0 (+4.0 at home); no odds field read, clean', /All NBA games on file \(40\): home sides 104\.0, away sides 100\.0 \(\+4\.0 at home\)/.test(hr) && oddsRead.size === 0 && clean(hr), [...oddsRead, hr.slice(-200)]);
    const few = sec(asked(mkD('nba', { metas: metas.filter(m => m.id < 503 || (m.id >= 520 && m.id < 530)) })), 'HOME & ROAD SCORING');
    check('…three home games is too few: no section', few === '', few);
    // (review) a listed 0-0 final (a game Real has nothing for) is no result
    const z0 = sec(asked(mkD('nba', { metas: metas.concat([metaRow(590, A, true, 0, 0, 0.5, 'nba')]), flow: { sched: {}, perTeam: {}, sums: lg } })), 'HOME & ROAD SCORING');
    check('…(review) a listed 0-0 final changes nothing', z0 === hr, z0.slice(0, 400));
  }

  // ===================================================================== FORM BY OPPONENT LEVEL (men's college)
  {
    // ATA's last 10 against O1301…O1310: the first four win 60% of their other games (as LEC does), the next three 90%, the last three 20%
    const res = [[80, 70], [75, 70], [65, 70], [90, 80], [60, 85], [62, 80], [70, 68], [90, 59], [85, 65], [80, 70]], conf = ['', '', '', '', 'SEC', 'SEC', 'Big East', '', '', ''];
    const metas = res.map(([us, them], i) => metaRow(600 + i, A, i % 2 === 0, us, them, i + 1, 'ncaam', 1301 + i, { conf: 'Patriot League', oconf: conf[i] }));
    metas.push(metaRow(699, H, true, 70, 60, 3, 'ncaam', 5999, { conf: 'Big East' }));
    const sums = {}, lvl = [6, 6, 6, 6, 9, 9, 9, 2, 2, 2]; let n = 0;
    const games = (tid, wins) => { for (let k = 0; k < 10; k++) { const id = 8000 + n++; sums[id] = { a: tid, h: 9000 + n, t: days(5), fin: k < wins ? [70, 60] : [60, 70], tl: [[0, 0]], fv: 1 }; } };
    lvl.forEach((w, i) => games(1301 + i, w)); games(H, 6);
    oddsRead.clear();
    const fo = sec(asked(mkD('ncaam', { metas, flow: { sched: {}, perTeam: {}, sums } })), 'FORM BY OPPONENT LEVEL');
    // all: 7-3, margins 10 + 5 - 5 + 10 - 25 - 18 + 2 + 31 + 20 + 10 = 40 → +4.0 · peers (60%) 3-1, +5.0 · stronger 1-2, -41 / 3 = -13.7 · weaker 3-0, +61 / 3 = +20.3
    check('FORM BY OPPONENT LEVEL (ATA): all 7-3 (+4.0) · against sides like LEC (60% of its other 10) (4) 3-1 (+5.0) · stronger (3) 1-2 (-13.7) · weaker (3) 3-0 (+20.3) · LEC in the Big East (a power conference)',
      /ATA \(last 10, 10 opponents measured by their win share in their other games on file\): all 7-3 \(\+4\.0\) · against sides like LEC \(it wins 60% of its other 10, ±15\) \(4\) 3-1 \(\+5\.0\) · stronger \(3\) 1-2 \(-13\.7\) · weaker \(3\) 3-0 \(\+20\.3\) · LEC plays in the Big East \(a power conference\)/.test(fo), fo);
    // the losses by 15+ to power-conference sides: 60-85 v O1305, 62-80 v O1306 (SEC) — without them 7-1, (40 + 43) / 8 = +10.4
    check('…losses by 15+ to power-conference sides: 60-85 v O1305, 62-80 v O1306 — without them 7-1 (+10.4)', /\n {2}losses by 15\+ to power-conference sides: 60-85 v O1305, 62-80 v O1306 — without them 7-1 \(\+10\.4\)/.test(fo), fo);
    check('…no odds field read, clean', oddsRead.size === 0 && clean(fo), [...oddsRead]);
    const nb = sec(asked(mkD('nba', { metas: metas.map(m => m), flow: { sched: {}, perTeam: {}, sums } })), 'FORM BY OPPONENT LEVEL');
    check('…the NBA has no conference lines', /ATA \(last 10/.test(nb) && !/conference/.test(nb), nb);
    // (review) a conference written as an object ({ name }) reads the same; one that is neither a name nor has one is left out (no "[object Object]")
    const metasO = res.map(([us, them], i) => metaRow(600 + i, A, i % 2 === 0, us, them, i + 1, 'ncaam', 1301 + i, { conf: { name: 'Patriot League' }, oconf: conf[i] ? { name: conf[i] } : '' }));
    metasO.push(metaRow(699, H, true, 70, 60, 3, 'ncaam', 5999, { conf: { name: 'Big East' } }));
    check('…(review) conferences as objects read the same', sec(asked(mkD('ncaam', { metas: metasO, flow: { sched: {}, perTeam: {}, sums } })), 'FORM BY OPPONENT LEVEL') === fo);
    const metasX = res.map(([us, them], i) => metaRow(600 + i, A, i % 2 === 0, us, them, i + 1, 'ncaam', 1301 + i, { oconf: conf[i] ? { id: 7 } : '' }));
    metasX.push(metaRow(699, H, true, 70, 60, 3, 'ncaam', 5999, { conf: { id: 9 } }));
    const fx = sec(asked(mkD('ncaam', { metas: metasX, flow: { sched: {}, perTeam: {}, sums } })), 'FORM BY OPPONENT LEVEL');
    check('…(review) a conference with no name: no conference lines, clean', /ATA \(last 10/.test(fx) && !/\n {2}losses by 15|plays in the/.test(fx) && clean(fx), fx);
  }

  // ===================================================================== HOT SHOOTING BY SOURCE
  {
    // each half [fgm, tpm, ftp, ftt] on 40 tries: ordinary 18, 5, 10, 6 = 51 · led by threes 22, 12, 10, 6 = 66 then 18, 4, 10, 6 = 50 ·
    // led by twos and the line 23, 5, 14, 9 = 65 then 20, 5, 12, 8 = 57
    const S0 = (h1, h2) => { const z = () => [0, 0, 0, 0], x = { fgm: z(), fga: z(), tpm: z(), tpa: z(), ftp: z(), ftt: z(), pts: z(), c: {} };
      [[0, h1], [2, h2]].forEach(([k, [fm, tm, fp, tr]]) => { x.fgm[k] = fm; x.fga[k] = 40; x.tpm[k] = tm; x.tpa[k] = 3 * tm; x.ftp[k] = fp; x.ftt[k] = tr; x.pts[k] = 2 * fm + tm + fp; }); return x; };
    const ORD = [18, 5, 10, 6], pbp = {};
    const add = (id, h1, h2) => { pbp[id] = { a: A, h: 900 + id, ended: true, P: 4, S: { a: S0(h1, h2), h: S0(ORD, ORD) }, pl: {} }; };
    for (let i = 0; i < 6; i++) add(700 + i, ORD, ORD);
    add(706, [22, 12, 10, 6], [18, 4, 10, 6]); add(707, [22, 12, 10, 6], [18, 4, 10, 6]);
    add(708, [23, 5, 14, 9], [20, 5, 12, 8]); add(709, [23, 5, 14, 9], [20, 5, 12, 8]);
    const metas = Object.keys(pbp).map((id, i) => metaRow(+id, A, false, 100, 100, i + 1, 'nba'));
    const hs = sec(asked(mkD('nba', { metas, extra: { pbp } })), 'HOT SHOOTING BY SOURCE');
    // usual 1st half (6 × 51 + 2 × 66 + 2 × 65) / 10 = 56.8 — from three (90 + 72 + 30) / 10 = 19.2, from two and the line (216 + 60 + 100) / 10 = 37.6
    // on 6.6 trips; 2nd half 52.0 (from three 14.4, two and the line 37.6, 6.4 trips) · 8+ above = 64.8+: both pairs
    check('HOT SHOOTING BY SOURCE (ATA): usual 1st half 56.8 — 19.2 from three, 37.6 from two and the line on 6.6 trips; 2nd half 52.0',
      /ATA \(last 10 play by play; its usual 1st half 56\.8 — 19\.2 from three, 37\.6 from two and the line on 6\.6 trips; 2nd half 52\.0\): its 1st halves 8\+ above — /.test(hs), hs.slice(0, 300));
    check('…led by threes (2): 66.0 (36.0 from three, 30.0 from two and the line) → 50.0, -2.0 on the usual 2nd half (38.0 against 37.6, 6.0 trips against 6.4; 12.0 against 14.4)',
      /led by threes \(2\): 1st half 66\.0 \(36\.0 from three, 30\.0 from two and the line\) → 2nd half 50\.0, -2\.0 on the usual 2nd half \(from two and the line 38\.0 against 37\.6, 6\.0 trips to the line against 6\.4; from three 12\.0 against 14\.4\)/.test(hs), hs);
    check('…led by twos and the line (2): 65.0 (15.0 from three, 50.0 from two and the line) → 57.0, +5.0 (42.0 against 37.6, 8.0 trips against 6.4; 15.0 against 14.4)',
      /led by twos and the line \(2\): 1st half 65\.0 \(15\.0 from three, 50\.0 from two and the line\) → 2nd half 57\.0, \+5\.0 on the usual 2nd half \(from two and the line 42\.0 against 37\.6, 8\.0 trips to the line against 6\.4; from three 15\.0 against 14\.4\)/.test(hs) && clean(hs), hs);
    // the league: 70 side-halves — LEC's opponents' sides ordinary — the usual 51.8, 8+ above 59.8: only ATA's four, under the 10 a group needs
    const lg = {}; for (let i = 0; i < 25; i++) lg[7500 + i] = { a: 7600 + i, h: 7700 + i, ended: true, P: 4, S: { a: S0(ORD, ORD), h: S0(ORD, ORD) }, pl: {} };
    const hl = sec(asked(mkD('nba', { metas, extra: { pbp: { ...pbp, ...lg } } })), 'HOT SHOOTING BY SOURCE');
    check('…the league line needs 10 hot halves in a group: none from 4', /ATA \(last 10 play by play/.test(hl) && !/All NBA games on file/.test(hl), hl.slice(-200));
    // live: tonight so far from tonight's play by play, periods 1–2 (ATA: 14 makes, 4 threes, 8 from the line on 5 trips = 40)
    const now = { a: A, h: H, ended: false, P: 4, S: { a: S0([14, 4, 8, 5], [0, 0, 0, 0]), h: S0([12, 2, 6, 4], [0, 0, 0, 0]) }, pl: {} };
    const lv = sec(asked(mkD('nba', { live: true, period: 2, periodName: '2nd', trm: 6, score: [40, 32], metas, extra: { pbp, pbpNow: now }, stats: { gameBoxScore: { periods: [], teamBoxScores: [] }, playerBoxScores: [] } })), 'HOT SHOOTING BY SOURCE');
    check('…live: TONIGHT so far (18.0 of 48 min, play by play): ATA 40 — 12 from three, 20 from two, 8 from the line on 5 trips', /TONIGHT so far \(18\.0 of 48 min, play by play\): ATA 40 — 12 from three, 20 from two, 8 from the line on 5 trips · LEC 32 — 6 from three, 20 from two, 6 from the line on 4 trips/.test(lv), lv.slice(-250));
  }

  // ===================================================================== HOT HANDS TONIGHT (live)
  {
    // Star tonight: 18 points, 7/12, 4/7 from three in 12' (18 minutes played) · his usual from the 8 games read in full: 180 points in 264
    // minutes = 0.68 a minute, 130 shots = 0.49, no threes · his log: threes 5, 4, 3, 4, 2, 3, 1, 5, 0, 4; points 30, 25, 20, 18, 15, 22, 12, 28, 10, 19
    const t3 = [5, 4, 3, 4, 2, 3, 1, 5, 0, 4], pts = [30, 25, 20, 18, 15, 22, 12, 28, 10, 19];
    const log = pts.map((p, i) => ({ teamId: A, homeTeamId: A, awayTeamId: 900, played: true, statValues: sv({ min: 34, pts: p, '3fg': `${t3[i]}/8` }) }));
    const box = [{ teamId: A, playerId: 101, player: { id: 101, firstName: 'P', lastName: 'Star' }, statValues: sv({ min: 12, pts: 18, fg: '7/12', '3fg': '4/7' }) }, { teamId: A, playerId: 105, player: { id: 105, firstName: 'P', lastName: 'Two' }, statValues: sv({ min: 12, pts: 4, fg: '2/5', '3fg': '0/1' }) }];
    const d = mkD('nba', { live: true, period: 2, periodName: '2nd', trm: 6, score: [30, 26], deep: deepA, metas: metasA, key: [{ id: 101, teamId: A, firstName: 'P', lastName: 'Star' }], feeds: [{ playerBoxScores: log }], stats: { gameBoxScore: { periods: [], teamBoxScores: [] }, playerBoxScores: box } });
    const hh = sec(asked(d), 'HOT HANDS TONIGHT');
    check('HOT HANDS TONIGHT: Star 18 points, 4/7 from three in 12\' — 1.50 a minute (usual 0.68), 1.00 shots a minute (usual 0.49) — shooting more than usual, more threes too',
      /ATA \(18\.0 of 48 min played\): P Star 18 points, 4\/7 from three in 12' — 1\.50 points a minute \(usual 0\.68\), 1\.00 shots a minute \(usual 0\.49\) — shooting more than usual, more threes too/.test(hh), hh);
    // 4+ threes in 5/10 (5, 4, 4, 5, 4), 5+ in 2 of those · 18+ points in 7/10 — 18, 19, 20, 22, 25, 28, 30: median 22, P25 19.5 → 20, P75 26.5 → 27
    check('…his log: 4+ threes in 5/10, 5+ in 2 of those · 18+ points by the end in 7/10 (finishing with a median 22, P25–P75 20–27)',
      /his log: 4\+ threes in 5\/10, 5\+ in 2 of those · 18\+ points by the end in 7\/10 \(finishing with a median 22, P25–P75 20–27\)/.test(hh), hh);
    check('…a player on his usual pace (Two, 4 in 12\') is no row; clean', !/P Two/.test(hh) && clean(hh), hh);
    check('…pre-game: no section', sec(pre, 'HOT HANDS TONIGHT') === '');
    // at the end of regulation (no time left to play) the section stays out
    const end = sec(asked(mkD('nba', { live: true, period: 4, periodName: '4th', trm: 0, score: [90, 88], deep: deepA, metas: metasA, stats: d.stats })), 'HOT HANDS TONIGHT');
    check('…at the end of regulation: none', end === '', end);
  }

  // ===================================================================== (review) Real's all-zero boxes are no games
  {
    const deepZ = { ...deepA }, metasZ = metasA.slice();
    for (let g = 1; g <= 4; g++) { const id = 800 + g, opp = 900 + id, z = t => [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ teamId: t, playerId: t === A ? ROSTER[k][0] : 6000 + 10 * g + k, player: { id: t === A ? ROSTER[k][0] : 6000 + 10 * g + k, firstName: 'P', lastName: t === A ? ROSTER[k][1] : 'z' + k }, position: 'G', started: k < 5 ? 1 : 0, statValues: sv({ min: 0, pts: 0, fg: '0/0', '3fg': '0/0', fts: '0/0', reb: 0, ast: 0, pf: 0 }) }));
      deepZ[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ fg: '0/0', '3fg': '0/0', fts: '0/0', reb: 0 }) }, { teamId: opp, statValues: sv({ fg: '0/0', '3fg': '0/0', fts: '0/0', reb: 0 }) }] }, playerBoxScores: z(A).concat(z(opp)), metadata: {} };
      metasZ.push(metaRow(id, A, true, 100, 90, g / 10, 'nba')); }
    const zz = asked(mkD('nba', { deep: deepZ, metas: metasZ, players: OUT_NOW }));
    const same = ['SECOND QUARTERS & BENCH UNITS', 'SHORT-HANDED USAGE', 'FOUL TROUBLE & MINUTES', 'MINUTES SWINGS', 'SCORING TREND'].filter(n => sec(zz, n) !== sec(pre, n));
    check('(review) four newer all-zero boxes change none of the sections read from the games read in full', !same.length, same);
  }

  // ===================================================================== nothing on file, every sport, pre-game and live
  for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw', 'nfl', 'ncaaf', 'nhl', 'mlb', 'ncaabb', 'soccer', 'tennis', 'ufc', 'golf']) {
    for (const lv of [false, true]) {
      const txt = asked(mkD(sp, lv ? { live: true, period: 2, periodName: '2nd', trm: 5, score: [10, 8], stats: { gameBoxScore: { periods: [], teamBoxScores: [] }, playerBoxScores: [] } } : {}));
      if (/SECOND QUARTERS|SHORT-HANDED|HOME & ROAD|FOUL TROUBLE &|FORM BY OPPONENT|MINUTES SWINGS|HOT SHOOTING BY|HOT HANDS|SCORING TREND/.test(txt)) check(`nothing on file (${sp}${lv ? ', live' : ''}): no 1.50 section`, false, txt.slice(0, 200));
    }
  }
  check('nothing on file in 13 sports, pre-game and live: no 1.50 section, no crash', !crashed().length, crashed());

  // ===================================================================== the asks of the report, filed under the sections
  const ASKS = [['nba', 'SECOND-QUARTER SWINGS', 'SECOND QUARTERS & BENCH UNITS'], ['nba', 'DOUBLE-TEAM PASSING', 'DEFENSE VS POSITION'], ['nba', 'LIVE HOT-HAND LOAD', 'HOT HANDS TONIGHT'],
    ['nba', 'USAGE REDISTRIBUTION', 'SHORT-HANDED USAGE'], ['nba', 'ROAD OFFENSE SPLIT', 'HOME & ROAD SCORING'], ['nba', 'SHOT-QUALITY PERSISTENCE', 'HOT SHOOTING BY SOURCE'],
    ['nba', 'STAR USAGE ON PACE', 'HOT HANDS TONIGHT'], ['nba', 'MINUTES VOLATILITY', 'MINUTES SWINGS'], ['ncaam', 'ROTATION SURPRISE', 'ROTATION LATELY'],
    ['ncaam', 'FOUL TREND', 'FOULS & FREE THROWS FOR AND AGAINST'], ['ncaam', 'RECENT FORM VS OPPONENT LEVEL', 'FORM BY OPPONENT LEVEL'], ['ncaam', 'FOUL TROUBLE LOAD', 'FOUL TROUBLE & MINUTES'],
    ['ncaam', 'FIRST-TO-SECOND HALF PACE SHIFT', 'SECOND HALF AFTER THE FIRST'], ['ncaam', 'MINUTES PROJECTION BY FOUL TROUBLE', 'FOUL TROUBLE & MINUTES'], ['ncaaw', 'RECENT TREND', 'SCORING TREND'],
    ['ncaaw', 'MINUTES VOLATILITY', 'MINUTES SWINGS']];
  const miss = ASKS.filter(([sp, a, to]) => S.fixCover(S.readingKey(a, []), sp, 5) !== to);
  check('every ask of the report is filed under its section (a record marked 5)', !miss.length, miss.map(([sp, a]) => `${sp} ${a} → ${S.fixCover(S.readingKey(a, []), sp, 5)}`));
  check('…none was covered before these rows', integrated || ASKS.every(([sp, a]) => S0.fixCover(S0.readingKey(a, []), sp, 5) == null));
  check('…the same names in every other basketball sport', ASKS.every(([, a, to]) => ['nba', 'wnba', 'ncaam', 'ncaaw'].every(sp => S.fixCover(S.readingKey(a, []), sp, 5) === to)));
  const others = ['nfl', 'ncaaf', 'nhl', 'mlb', 'ncaabb', 'soccer', 'tennis', 'ufc', 'golf'];
  const leak = ASKS.flatMap(([, a]) => others.filter(sp => S.fixCover(S.readingKey(a, []), sp, 5) !== S0.fixCover(S0.readingKey(a, []), sp, 5)).map(sp => `${sp} ${a}`));
  check('…and in no other sport (the rows are basketball\'s)', !leak.length, leak);
  const NEW = ROWS.filter(r => r[3] === 6).map(r => r[1]);
  check('a new section\'s own name moves a record marked 5, never one marked 6', NEW.every(n => S.fixCover(n, 'nba', 5) === n && S.fixCover(n, 'nba', 6) == null), NEW.map(n => `${n}: ${S.fixCover(n, 'nba', 5)} / ${S.fixCover(n, 'nba', 6)}`));
  check('…an alias on an older section moves at any mark', ['ROTATION SURPRISE', 'FOUL TREND', 'DOUBLE-TEAM PASSING'].every(a => S.fixCover(S.readingKey(a, []), 'ncaam', 6) != null));
  done();
})();
