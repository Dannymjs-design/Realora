/* 1.93.0 — "When it came in" on a side's page while its game is on: tonight's own row has its moment for a number of the side's box too (assists here), not for its points alone, and a quarter that is over says when. The owner, Dec 30 2026: "When it came in should be filled the same way".
 * The world is tests/v186_sx_now_unit.js's own: tonight's NBA game is a past one cut at a moment, on a clock the test holds; the side's assists are put in its box as its plays have them. RP_FILE=<the script before>: both checks but the guard are wrong. */
const fs = require('fs'), path = require('path');
const F0 = fs.readFileSync(path.join(__dirname, 'v186_sx_now_unit.js'), 'utf8').split('\n(async () => {')[0], X = new Function('require', '__dirname', 'process', 'globalThis', `${F0}\nreturn { T, words, side, F, G, world, done };`)(require, __dirname, process, globalThis), { T, words, side, F, G, world, done } = X;

(async () => {
  globalThis.matchMedia = () => ({ matches: false });
  const A = G.nba.a.id, P = F.now.P.slice().sort((a, b) => a.sequence - b.sequence), ast = P.filter(p => p.type === 'FieldGoalMade' && p.teamId === A && p.secondaryPlayerId), sec = p => { const [m, s] = p.display.clock.time.split(':').map(Number); return m * 60 + s; }, box = F.now.stats.gameBoxScore.teamBoxScores.find(t => t.teamId === A);
  for (const v of box.statValues) if (v.label === 'ast') v.value = String(ast.length); // (the cut's box has the same 17 for everybody)
  F.now.feed.plays = [...P.flatMap((p, i) => [p, { ...p, id: p.id + 500000 + i, type: 'FieldGoalMissed', label: "18' jumper", points: 0, secondaryPlayerId: null, metadata: {}, additionalInfo: { nbaGameEventId: 90000 + i } }])].reverse(); // (as many plays as a game on has: a miss beside every basket; 1.93.0: still under the hundred a whole game has at least)
  const W = await world(), US = side('nba'); W.list('nba'); const n1 = ast.filter(p => p.period === 1).length, k = Math.max(1, Math.floor(ast.length / 2)), at = i => `${Math.floor(sec(ast[i]) / 60)}:${String(sec(ast[i]) % 60).padStart(2, '0')} ${['1st', '2nd', '3rd', '4th'][ast[i].period - 1]}`;
  const open = async (part, line) => { await W.open(US, { stat: 'ast', part, win: 'l10' }, 3); W.S.view.sx.line = line; W.S.view.sx.lnT = 1; return W.secs(70); };
  const a = await open('full', k - 0.5), wa = words(a.part('wh'));
  await T('0 (guard) the game is on and the side\'s assists so far are the ones its plays have', () => [ast.length > 6 && +((a.m.tonight || {}).v) === ast.length && n1 > 1, [ast.length, a.m.tonight && a.m.tonight.v, n1]]);
  await T(`1 the whole game: tonight passed ${k - 0.5} at the clock of its assist number ${k}`, () => [wa.includes(`Tonight: passed ${k - 0.5} at ${at(k - 1)}`), [at(k - 1), wa.slice(0, 260)]]);
  const b = await open('q1', n1 - 0.5), wb = words(b.part('wh'));
  await T('2 the 1st quarter, over an hour ago: the same, at the clock of its last one that counted', () => [wb.includes(`Tonight: passed ${n1 - 0.5} at ${at(n1 - 1)}`), [at(n1 - 1), wb.slice(0, 260)]]);
  done();
})();
