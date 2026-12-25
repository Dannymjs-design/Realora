// 1.84.46 — a quarter or half pick on a player with nothing counted by the break is not graded with another man's numbers. The owner, Dec 25 2026, told "his pick
// for that part can be graded with the numbers of another player with the same last name" and asked "Want me to fix that too?": "Fix that too".
// A part's rows (the box kept at the break, or tonight's play-by-play at the review) hold whoever had something by then, and findBox takes the only row of a last
// name; who he is now comes from the game's whole box, by his id. Made up in Real's shapes, each number by hand. (guard) holds before and after.
//   node tests/v226_part_names_unit.js   (RP_FILE=<another copy>)
'use strict';
process.env.TZ = 'UTC';
const path = require('path'), { load, check, done } = require('./_script');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const S = load(['cur', 'trackPick', 'settleOf', 'pboxKey', 'partBoxes'], { settings: { minConf: 60 } }, { file: FILE });
const A = 1, H = 2, sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
const row = (id, f, l, t, st, ids = true) => ({ ...(ids ? { id: id * 7, playerId: id } : {}), teamId: t, player: { ...(ids ? { id } : {}), firstName: f, lastName: l }, position: 'G', started: 1, minutes: 30, seconds: 0, statValues: sv(st) });
const G = (sp, id = 9200) => ({ id, sport: sp, season: 2027, status: 'final', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamId: A, homeTeamId: H, awayTeamScore: 101, homeTeamScore: 108, awayTeam: { key: 'AWY', name: 'Aways' }, homeTeam: { key: 'HOM', name: 'Homes' }, dateTime: '2026-12-18T00:00:00Z' });
// NBA: Jalen Banks (21, HOM) had nothing at the half and ended with 11; Marcus Banks (22, AWY) had 14 at the half, 20 at the end. Six others fill the box.
const rest = [31, 32, 33, 41, 42, 43].map((id, i) => [id, 'Kit', `Filler${'abcdef'[i]}`, i < 3 ? A : H]);
const box = [row(21, 'Jalen', 'Banks', H, { min: 30, pts: 11, reb: 3 }), row(22, 'Marcus', 'Banks', A, { min: 34, pts: 20, reb: 6 }), ...rest.map(([id, f, l, t]) => row(id, f, l, t, { min: 25, pts: 10, reb: 4 }))];
const half = [row(22, 'Marcus', 'Banks', A, { min: 17, pts: 14, reb: 2 }), ...rest.map(([id, f, l, t]) => row(id, f, l, t, { min: 12, pts: 5, reb: 2 }))];
const rec = sp => ({ sport: sp, kind: 'pre', at: Date.now() - 9e6, frac: 1, fracRaw: 1, live: null, names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, pred: { projected_points: { away: 100, home: 104 }, team_picks: [], player_props: [], player_projections: [], risks: [], key_factors: [] } });
const prop = (player, market, line, pick = 'over') => ({ player, team: 'HOM', market, line: String(line), pick, projection: 1, confidence: 62 });
const put = (sp, g, bx, rows, from) => { S.partBoxes.clear(); Object.assign(S.cur, { game: g, sport: sp, key: `${sp}:${g.id}`, gameId: g.id, watch: { sport: sp, id: g.id }, livePeriods: [], liveBox: bx, liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), boxMom: null, preds: {}, data: null, finalBox: `${sp}:${g.id}`, partPq: from === 'pq' ? { k: S.pboxKey(sp, g.id), rows } : null }); if (from !== 'pq') S.partBoxes.set(S.pboxKey(sp, g.id), rows); };
const say = (sp, g, ...a) => { const x = S.trackPick(prop(...a), true, rec(sp), g, S.cur.liveBox); return `${x?.done} · ${x?.txt}`; };
for (const from of ['box', 'pq']) { const g = G('nba'); put('nba', g, box, { 2: half }, from); const w = from === 'pq' ? 'the play-by-play' : "the break's box";
  const r = [say('nba', g, 'Jalen Banks', '1st Half Points', 7.5), say('nba', g, 'Jalen Banks', '1st Half Points', 7.5, 'under'), say('nba', g, 'Jalen Banks', '2nd Half Points', 7.5)];
  check(`nba, ${w}: Jalen Banks, nothing by the half and 11 in all: 1st Half Over 7.5 lost and Under won with 0 (not Marcus's 14), 2nd Half Over 7.5 won with 11`, /^lost · 1st half: finished with 0/.test(r[0]) && /^won · 1st half: finished with 0/.test(r[1]) && /^won · 2nd half: finished with 11/.test(r[2]), r);
  const m = [say('nba', g, 'Marcus Banks', '1st Half Points', 7.5), say('nba', g, 'Marcus Banks', '2nd Half Points', 7.5)]; check(`(guard) nba, ${w}: Marcus Banks, 14 and 6`, /^won · 1st half: finished with 14/.test(m[0]) && /^lost · 2nd half: finished with 6/.test(m[1]), m); }
{ // the review settles a game that is not the one on screen: only its box is lent, never the game
  const g = G('nba'), other = G('nba', 9999); put('nba', g, box, { 2: half }, 'box'); S.cur.game = other; S.cur.watch = { sport: 'nba', id: 9999 };
  const saved = rec('nba'); saved.pred.player_props = [prop('Jalen Banks', '1st Half Points', 7.5), prop('Marcus Banks', '1st Half Points', 7.5)];
  const r = S.settleOf(saved, 'nba', g, { playerBoxScores: box, gameBoxScore: { periods: [], teamBoxScores: [] } }, true), at = Object.fromEntries((r?.picks || []).map(p => [p.ref, p.done]));
  check('a review with another game on screen: P1 (Jalen) lost, P2 (Marcus) won', at.P1 === 'lost' && at.P2 === 'won', at); }
{ // football's play-by-play: Ray Cole caught nothing in the 1st half, his namesake on the other side 60 yards
  const g = G('nfl'), bx = [row(51, 'Ray', 'Cole', H, { rec: 3, reyds: 41 }), row(52, 'Dez', 'Cole', A, { rec: 7, reyds: 88 }), ...rest.map(([id, f, l, t]) => row(id, f, l, t, { rec: 2, reyds: 20 }))], pq = [row(52, 'Dez', 'Cole', A, { rec: 5, reyds: 60 }), ...rest.map(([id, f, l, t]) => row(id, f, l, t, { rec: 1, reyds: 10 }))];
  put('nfl', g, bx, { 2: pq }, 'pq'); const r = [say('nfl', g, 'Ray Cole', '1st Half Receiving Yards', 20.5), say('nfl', g, 'Ray Cole', '2nd Half Receiving Yards', 30.5), say('nfl', g, 'Dez Cole', '1st Half Receiving Yards', 20.5)];
  check('nfl: Ray Cole 0 and 41, Dez Cole 60', /^lost · 1st half: finished with 0/.test(r[0]) && /^won · 2nd half: finished with 41/.test(r[1]) && /^won · 1st half: finished with 60/.test(r[2]), r); }
{ // no whole box with him in it, or one of another game: his name decides, as before
  const g = G('nba'); put('nba', g, box, { 2: [...half, row(21, 'Jalen', 'Banks', H, { min: 9, pts: 4, reb: 1 })] }, 'box');
  check('(guard) with a row of his own at the half: 4 and 7', /finished with 4/.test(say('nba', g, 'Jalen Banks', '1st Half Points', 3.5)) && /finished with 7/.test(say('nba', g, 'Jalen Banks', '2nd Half Points', 3.5)), say('nba', g, 'Jalen Banks', '1st Half Points', 3.5));
  const no = box.map(b => ({ ...b, id: undefined, playerId: undefined, player: { firstName: b.player.firstName, lastName: b.player.lastName } })); put('nba', g, no, { 2: half }, 'box');
  check('(guard) rows without ids: by the name, Marcus as he was', /finished with 14/.test(say('nba', g, 'Marcus Banks', '1st Half Points', 7.5)), say('nba', g, 'Marcus Banks', '1st Half Points', 7.5)); }
done();
