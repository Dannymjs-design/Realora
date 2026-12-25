// 1.84.45 (B, grading) — a player's threes in a half or a quarter, where the break's box wasn't read: at the review they are counted from Real's play-by-play
// (pbpSummary's pq → pqRows → cur.partPq). That count took every basket of 3 points for a three, so a two with its free throw was one, and a four-point
// three none: "1st Half 3-Pointers Made Over 0.5" was graded won for a man with no three. It counts by threeOf now, the rule of the section beside it.
// On Real's own finished games before Dec 24, 2026 (139 of them, every player with a try from three, Over 0.5 / 1.5 / 2.5 in a half and the 1st quarter):
// 274 of 17,904 lines were graded the wrong way before (191 won that were lost, 83 lost that were won), 4 now (a man Real's box has twice, and one
// with nothing counted who is given a namesake's row: not a matter of threes).
// The game is made up in Real's shapes, each number counted by hand from its plays. Checks marked (guard) hold before and after; every other fails before.
//   node tests/v225_part_threes_unit.js   (RP_FILE=<another copy>)
'use strict';
process.env.TZ = 'UTC';
const path = require('path'), { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const S = load(['cur', 'trackPick', 'pbpSummary', 'pqRows', 'pboxKey'], { settings: { minConf: 60 } }, { file: FILE });
const A = 1, H = 2, sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
let q = 0; const fg = (id, per, points, distance, label, fts) => ({ id: ++q, sequence: q, type: 'FieldGoalMade', teamId: H, period: per, timeRemainingMinutes: 5, timeRemainingSeconds: 0, points, distance, label, metadata: fts ? { fts } : {}, primaryPlayerId: id, secondaryPlayerId: null });
const ft = (id, per, n, of) => ({ id: ++q, sequence: q, type: 'FreeThrows', teamId: H, period: per, timeRemainingMinutes: 4, timeRemainingSeconds: 0, points: n, distance: null, label: `${n}/${of} free throws`, metadata: { fts: `${n}/${of}` }, primaryPlayerId: id });
// Sam Star (11): 1st quarter — an and-1 two from 6 ft; 2nd — an and-1 layup; 3rd — a three; 4th — an and-1 two from 11 ft, 2 of 2 at the line. One three, 14 points.
// Lee Long (12): 1st — a four-point three; 2nd — a two from 23 ft; 3rd — a three; 4th — a layup. Two threes, 11 points.
const game = (sp, half) => { q = 0; const P = [fg(11, 1, 3, 6, "6' drive bank floater and-1", '1/1'), fg(12, 1, 4, 26, "26' three and-1", '1/1'), fg(11, half ? 1 : 2, 3, 2, "2' layup and-1", '1/1'), fg(12, half ? 1 : 2, 2, 23, "23' jumper"),
  fg(11, half ? 2 : 3, 3, 25, "25' three"), fg(12, half ? 2 : 3, 3, 24, "24' three"), fg(11, half ? 2 : 4, 3, 11, "11' jumper and-1", '1/1'), ft(11, half ? 2 : 4, 2, 2), fg(12, half ? 2 : 4, 2, 2, "2' layup")];
  let h = 0; for (const p of P) { h += p.points; p.awayTeamScore = 0; p.homeTeamScore = h; }
  const g = { id: 9100, sport: sp, season: 2027, status: 'final', isClosed: true, period: half ? 2 : 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamId: A, homeTeamId: H, awayTeamScore: 0, homeTeamScore: h, awayTeam: { key: 'AWY', name: 'Aways' }, homeTeam: { key: 'HOM', name: 'Homes' }, dateTime: '2026-12-18T00:00:00Z' };
  const row = (id, f, l, pts, t) => ({ id: id * 7, playerId: id, teamId: H, player: { id, firstName: f, lastName: l }, position: 'G', started: 1, minutes: 34, seconds: 0, statValues: sv({ min: 34, pts, '3fg': t, reb: 4, ast: 0 }) }), box = [row(11, 'Sam', 'Star', 14, '1/3'), row(12, 'Lee', 'Long', 11, '2/4')];
  const rows = S.pqRows(S.pbpSummary({ game: g, plays: P }, sp), box, sp);
  Object.assign(S.cur, { game: g, sport: sp, key: `${sp}:9100`, gameId: 9100, watch: { sport: sp, id: 9100 }, livePeriods: [], liveBox: box, liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, preds: {}, data: null, finalBox: `${sp}:9100`, partPq: rows ? { k: S.pboxKey(sp, 9100), rows } : null }); return { g, box, sp }; };
const say = (G, player, market, line, pick = 'over') => { const x = S.trackPick({ player, team: 'HOM', market, line: String(line), pick, projection: 1, confidence: 62 }, true, { sport: G.sp, kind: 'pre', at: Date.now() - 9e6, frac: 1, fracRaw: 1, live: null, names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, pred: { projected_points: { away: 80, home: 80 }, team_picks: [], player_props: [], player_projections: [], period_points: [] } }, G.g, G.box, false, false); return x ? `${x.done} · ${x.txt}` : 'not followed'; };
for (const sp of ['nba', 'wnba', 'ncaaw']) { const G = game(sp), M = '3-Pointers Made';
  const r = [say(G, 'Sam Star', `1st Half ${M}`, 0.5), say(G, 'Sam Star', `1st Quarter ${M}`, 0.5), say(G, 'Sam Star', `2nd Half ${M}`, 0.5), say(G, 'Sam Star', `1st Half ${M}`, 0.5, 'under')];
  check(`${sp}: Sam Star, no three in the 1st half (two and-1 twos): Over 0.5 lost, Under 0.5 won, the 1st quarter's lost; his one three is in the 2nd half: Over 0.5 won`, /^lost · 1st half: finished with 0/.test(r[0]) && /^lost · 1st quarter: finished with 0/.test(r[1]) && /^won · 2nd half: finished with 1/.test(r[2]) && /^won/.test(r[3]), r);
  const l = [say(G, 'Lee Long', `1st Half ${M}`, 0.5), say(G, 'Lee Long', `1st Quarter ${M}`, 0.5), say(G, 'Lee Long', `2nd Half ${M}`, 1.5)];
  check(`${sp}: Lee Long, a four-point three in the 1st quarter, a long two after it: Over 0.5 won in the half and the quarter, "2nd Half Over 1.5" lost with 1`, /^won · 1st half: finished with 1/.test(l[0]) && /^won · 1st quarter: finished with 1/.test(l[1]) && /^lost · 2nd half: finished with 1/.test(l[2]), l);
  const p = [say(G, 'Sam Star', '1st Half Points', 5.5), say(G, 'Lee Long', '1st Half Points', 6.5)]; check(`(guard) ${sp}: their points by part as before — 6 and 6 in the 1st half`, /^won · 1st half: finished with 6/.test(p[0]) && /^lost · 1st half: finished with 6/.test(p[1]), p); }
{ const G = game('ncaam', true), r = [say(G, 'Sam Star', '1st Half 3-Pointers Made', 0.5), say(G, 'Sam Star', '2nd Half 3-Pointers Made', 0.5), say(G, 'Lee Long', '1st Half 3-Pointers Made', 0.5)]; check('men\'s college (two halves): the same — Star 0 and 1, Long 1', /^lost · 1st half: finished with 0/.test(r[0]) && /^won · 2nd half: finished with 1/.test(r[1]) && /^won · 1st half: finished with 1/.test(r[2]), r); }
done();
