// 1.93.0 (the owner, Dec 30 2026: "LOU + AUB game: the supporting stats show question marks. Try your best to piece them together"): a side's rushing yards by the part of the game.
// A run nobody is named on (a knee, a snap over everybody's head) is the side's own in the box and was in no count of the plays, so the whole of them missed the box and every part of that game had no number.
// Made-up game; every number is worked out here.   node tests/v270_when_pieces_unit.js   (RP_FILE: another copy of the script)
const fs = require('fs'), { load, check, done, hasName } = require('./_script');
const FILE = process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), has = hasName(fs.readFileSync(FILE, 'utf8'));
const S = load(['sxFeedParse', 'sxTmPart', 'sxStatBy'].filter(has), { settings: { apiKey: 'x' } }, { file: FILE });
let id = 0; const T1 = 501, T2 = 502;
const pl = (per, team, who, type, y, x = {}) => ({ id: ++id, sequence: id, gameId: 1, period: per, type, subType: null, teamId: team, primaryPlayerId: who, secondaryPlayerId: x.b ?? null, tertiaryPlayerId: null, quaternaryPlayerId: null, distance: y, points: 0, label: x.l || `${y}-yd rush`, display: { clock: { period: `Q${per}`, time: '9:00' } }, awayTeamScore: 0, homeTeamScore: 0, homeTeamId: T2, awayTeamId: T1, tags: [], metadata: {}, additionalInfo: { possessionTeamId: x.o ?? team, driveSequence: per, down: 1, distanceToGo: 10, yardsToEndzone: 60, totalYardsGained: x.t ?? y, noPlay: false, penalties: [] } });
// runs of 12 and 5 in the 1st quarter, a snap lost for 29 in the 2nd, 8 in the 3rd, two knees of 2 and 1 in the 4th; a catch of 20 in the 1st, 7 in the 4th
const runs = [[1, 11, 12], [1, 12, 5], [2, null, -29], [3, 11, 8], [4, null, -2], [4, null, -1]], catches = [[1, 20], [4, 7]];
const plays = [...runs.map(([q, w, y]) => pl(q, T1, w, 'Rush', y, { l: w == null && q === 4 ? 'Kneel' : undefined, t: w == null && q === 4 ? 2 * y : y })), ...catches.map(([q, y]) => pl(q, T1, 13, 'PassCompleted', y, { b: 14, l: `${y}-yd catch` })), pl(1, T2, 21, 'Rush', 4)];
const ru = runs.reduce((t, r) => t + r[2], 0), py = catches.reduce((t, r) => t + r[1], 0), of = (L, q, i) => L.filter(r => r[0] === q).reduce((t, r) => t + r[i], 0);
(async () => {
  for (const sp of ['ncaaf', 'nfl']) {
    const sum = await S.sxFeedParse({ game: { id: 1, awayTeamId: T1, homeTeamId: T2 }, plays }, sp, 'all'), box = n => ({ tb: [{ teamId: T1, sv: [['yds', n + py], ['ruyds', n], ['pyds', py]] }, { teamId: T2, sv: [['yds', 4], ['ruyds', 4], ['pyds', 0]] }], pb: [], per: [] }), at = (k, q, n = ru) => S.sxTmPart(S.sxStatBy(sp, 't', 'for', k), sp, sum, String(T1), String(T2), 'for', `q${q}`, 'full', 0, box(n));
    check(`${sp}: the box's ${ru} rushing yards are the men's and the side's own runs together`, [1, 2, 3, 4].every(q => (at('ruyds', q) || {}).v === of(runs, q, 2)), [1, 2, 3, 4].map(q => (at('ruyds', q) || {}).v).join(' '));
    check(`${sp}: and its total yards by the quarter`, [1, 2, 3, 4].every(q => (at('yds', q) || {}).v === of(runs, q, 2) + of(catches, q, 1)), [1, 2, 3, 4].map(q => (at('yds', q) || {}).v).join(' '));
    check(`${sp}: a box the plays don't come to still has none`, (at('ruyds', 1, ru + 9) || {}).v == null);
  }
  done();
})();
