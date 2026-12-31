// 1.96.0 — Real's own live pushes: the plays on its game socket, and its live box started by its own page. Plain Node: node tests/v307_push_unit.js   (RP_FILE=<another copy>)
//  a. the store of counts from plays (plSee, plOf)
const { load, check, done } = require('./_script');
const ok = (w, c, got) => check(w, !!c, got);
const S = load(['~plSee', '~plOf', '~plG', 'cur']);
const T = 1.8e12, pl = (id, t, men, o = {}) => ({ id, t: T + t * 1000, men: Object.entries(men).map(([pid, c]) => ({ pid, c })), ...o });
if (S.plSee) {
  ok('a1 nothing told, nothing said', S.plOf(1, 7) === null);
  ok('a2 two plays are two', S.plSee(1, 'nba', [pl(10, 0, { 7: { 1: 2, 2: 0 } }), pl(11, 30, { 7: { 1: 4, 2: 0 }, 8: { 2: 1 } })], 'push', T + 31000) === 2);
  let o = S.plOf(1, 7); ok('a3 his newest line, each count since the play it has stood from', o.c[1] === 4 && o.t[1] === T + 30000 && o.c[2] === 0 && o.t[2] === T && o.src[1] === 'real', o);
  ok('a4 the same play again is nothing new', S.plSee(1, 'nba', [pl(11, 30, { 7: { 1: 4, 2: 0 }, 8: { 2: 1 } })], 'page', T + 60000) === 0);
  ok('a5 a play changed: the newest version of it', S.plSee(1, 'nba', [pl(11, 30, { 7: { 1: 5, 2: 0 } }, { u: T + 40000 })], 'push', T + 61000) === 1 && S.plOf(1, 7).c[1] === 5 && S.plOf(1, 8) === null, S.plOf(1, 7));
  ok('a6 …and an older version of it afterwards changes nothing', S.plSee(1, 'nba', [pl(11, 30, { 7: { 1: 4 } }, { u: T + 35000 })], 'page', T + 62000) === 0 && S.plOf(1, 7).c[1] === 5);
  ok('a7 a play taken back: what he had before it', S.plSee(1, 'nba', [pl(11, 30, {}, { dl: 1, u: T + 50000 })], 'push', T + 63000) === 1 && S.plOf(1, 7).c[1] === 2, S.plOf(1, 7));
  S.plSee(2, 'nhl', [pl(1, 0, { 7: { 11: 2, 60: 1 } })], 'push', T); S.plSee(2, 'nhl', [pl('n5', 4, { 7: { 11: 3 } })], 'nhl', T + 5000);
  o = S.plOf(2, 7); ok('a8 two sources: the further one, each count its own', o.c[11] === 3 && o.src[11] === 'nhl' && o.c[60] === 1 && o.src[60] === 'real', o);
  S.plSee(2, 'nhl', [pl('z', 9, { 7: { 11: 9 } })], 'nbap', T + 9000); ok('a9 the NBA\'s own play-by-play is compared, never handed on', S.plOf(2, 7).c[11] === 3);
  S.plSee(2, 'nba', [pl(1, 0, { 7: { 1: 30 } })], 'push', T); ok('a10 one id, two sports: two games', S.plOf(2, 7, 'nhl').c[11] === 3 && S.plOf(2, 7, 'nba').c[1] === 30);
  S.plSee(3, 'nba', [{ id: 1, t: T, men: [{ pid: 7, c: { fps: 3, 1: '12', 3: NaN, 2: 1 } }] }, null, { id: 2 }, { id: 3, men: [] }], 'page', T); ok('a11 a word, a string or no time is no count', JSON.stringify(S.plOf(3, 7).c) === '{"2":1}', S.plOf(3, 7));
  ok('a12 an unknown source is turned away', S.plSee(4, 'nba', [pl(1, 0, { 7: { 1: 1 } })], 'chat', T) === 0 && S.plOf(4, 7) === null);
  S.cur.watch = { id: 1, sport: 'nba' }; for (let i = 20; i < 30; i++) S.plSee(i, 'nba', [pl(1, 0, { 7: { 1: 1 } })], 'push', T); ok('a13 six games, the one on screen never let go', S.plG.size === 6 && !!S.plOf(1, 7) && !S.plOf(20, 7) && !!S.plOf(29, 7), [...S.plG.keys()]);
} else ok('a the store', false);
done();
