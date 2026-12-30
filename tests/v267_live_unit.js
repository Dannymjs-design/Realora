/* 1.91.0 — "When it came in" on a player whose game is on, with a count taken back tonight, in yellow. The owner, Dec 30 2026: "Just had a player austin reeves get a stat change from 3 rebounds to 2 and that made me lose".
 * The world is tests/v186_sx_now_unit.js's own: tonight's NBA game is a past one cut at a moment; two boxes of it are handed to the panel here as its own reads bring them, the first with one more. On the script before (RP_FILE) every check but the guard is wrong. */
const fs = require('fs'), path = require('path');
const F0 = fs.readFileSync(path.join(__dirname, 'v186_sx_now_unit.js'), 'utf8').split('\n(async () => {')[0].replace("'sxNwGo',", "'sxNwGo', 'stcSee', 'stcAll', 'sxWhShort', "), X = new Function('require', '__dirname', 'process', 'globalThis', `${F0}\nreturn { T, words, man, F, world, ME, done, now: () => NOW, set: t => { NOW = t; }, SRC };`)(require, __dirname, process, globalThis), { T, words, F, world, ME, done } = X, J = JSON.stringify;
const yellow = h => [...String(h).matchAll(/<p class="sxtk">([\s\S]*?)<\/p>/g)].map(x => words(x[1]).replace(/ ,/g, ','));

(async () => {
  globalThis.matchMedia = () => ({ matches: false });
  const W = await world(), S = W.S, n = F.now.pts(ME.id), has = !!S.stcSee; W.list('nba');
  const at = async (line, q = {}, k = 3) => W.open(ME, { stat: 'pts', win: 'l10', ln: null, ...q }, 1).then(() => { S.view.sx.line = line; S.view.sx.lnT = 1; return W.secs(k); });
  const a = await at(n - 1.5), gid = String((a.m.tonight || {}).gid);
  await T('0 (guard) tonight is on the card, and nothing of a change is said before there is one', () => [+a.m.tonight.v === n && /Tonight: passed/.test(words(a.part('wh'))) && !yellow(a.part('wh')).length, [n, gid, yellow(a.part('wh'))]]);
  const row = (id, t, pts, reb) => ({ playerId: +id, teamId: t, gameId: gid, player: { id: +id, firstName: 'P', lastName: `N${id}` }, statValues: [{ label: 'pts', value: String(pts) }, { label: 'reb', value: String(reb) }, { label: 'ast', value: '1' }] }), box = up => [row(ME.id, 1, n + up, 4), ...[1, 2, 3, 4, 5].map(i => row(9000 + i, i % 2 + 1, i * 3, i))];
  if (has) { S.stcSee('nba', gid, box(2), { clk: '3rd 5:00' }); X.set(X.now() + 30e3); S.stcSee('nba', gid, box(0), { clk: '3rd 4:12' }); X.set(X.now() + 60e3); S.stcSee('nba', gid, box(0), { clk: '3rd 3:10' }); }
  const b = await at(n + 0.5), Y = yellow(b.part('wh'));
  await T('1 it was over the line and isn\'t any more: said on the card, with when, though the game is in no count yet', () => [Y.length === 1 && Y[0] === `Stat change tonight: ${n + 2} → ${n} by 4:12 of the 3rd, it was over ${n + 0.5}`, [Y, has && J(S.stcAll()).slice(0, 300)]]);
  const u = await at(n + 0.5, { side: 'u' }), YU = yellow(u.part('wh'));
  await T('2 the Under of it: had passed the line', () => [YU.length === 1 && YU[0].endsWith(`it had passed ${n + 0.5}`), YU]);
  const c = await at(n - 1.5), YC = yellow(c.part('wh'));
  await T('3 a line it is past all the same: tonight is one of the card\'s games, "same result", "now"', () => [YC.length === 1 && YC[0].startsWith(`Stat change, same result: now ${n + 2} → ${n}`), YC]);
  await T('4 the number on track, the tiles and the short answer go by the count as it stands', () => [b.m.A && a.m.A && b.m.A.v >= n && !/stat change/.test(words(S.sxWhShort(c.m))), [a.m.A && a.m.A.v, b.m.A && b.m.A.v, words(S.sxWhShort(c.m))]]);
  done();
})();
