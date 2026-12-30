/* 1.92.0 — tonight's game, on: a count taken back while Realora was closed, as his Edge saw it. The owner, Dec 30 2026: "oh so realora has to be open while the games is happening?"
 * The world is tests/v186_sx_now_unit.js's own, as in tests/v267_live_unit.js; the browser has seen no box but the one of now. On the script before (RP_FILE) every check but the guard is wrong. */
const fs = require('fs'), path = require('path');
const F0 = fs.readFileSync(path.join(__dirname, 'v186_sx_now_unit.js'), 'utf8').split('\n(async () => {')[0].replace("'sxNwGo',", "'sxNwGo', 'stcSee', 'STE', 'STC', 'steHook', 'cur', "), X = new Function('require', '__dirname', 'process', 'globalThis', `${F0}\nreturn { T, words, man, F, world, ME, done, now: () => NOW, set: t => { NOW = t; }, SRC };`)(require, __dirname, process, globalThis), { T, words, F, world, ME, done } = X, J = JSON.stringify;
const yellow = h => [...String(h).matchAll(/<p class="sxtk">([\s\S]*?)<\/p>/g)].map(x => words(x[1]).replace(/ ,/g, ','));

(async () => {
  globalThis.matchMedia = () => ({ matches: false });
  const W = await world(), S = W.S, n = F.now.pts(ME.id), has = !!S.STE && !!S.steHook; W.list('nba');
  const at = async (line, q = {}) => W.open(ME, { stat: 'pts', win: 'l10', ln: null, ...q }, 1).then(() => { S.view.sx.line = line; S.view.sx.lnT = 1; return W.secs(3); });
  const a = await at(n - 1.5), T0 = a.m.tonight || {}, gid = String(T0.gid), card = a.m.card || {}, own = (card.team || {}).key || ME.key;
  await T('0 (guard) tonight is on the card, nothing of a change is said', () => [+T0.v === n && !yellow(a.part('wh')).length, [n, gid, own, T0.opp, T0.home]]);
  if (has) { const row = (at0, o = {}) => ['nba', '401900555', X.now() - 2 * 36e5, T0.home ? T0.opp : own, T0.home ? own : T0.opp, card.n || ME.n, T0.home ? 'h' : 'a', 'pts', n + 2, n, 3, 252, 0, at0]; S.STE.r = [row(X.now() - 9 * 60e3)]; S.STE.v++; S.steHook.took(); }
  const b = await at(n + 0.5), Y = yellow(b.part('wh'));
  await T('1 it was over the line and isn\'t any more: said on the card with when, though this browser saw one box of it', () => [Y.length === 1 && Y[0] === `Stat change tonight: ${n + 2} → ${n} by 4:12 of the 3rd, it was over ${n + 0.5}`, Y]);
  const u = await at(n + 0.5, { side: 'u' }), YU = yellow(u.part('wh'));
  await T('2 the Under of it: had passed the line', () => [YU.length === 1 && YU[0].endsWith(`it had passed ${n + 0.5}`), YU]);
  const c = await at(n - 1.5), YC = yellow(c.part('wh'));
  await T('3 a line it is past all the same: "same result", "now"; the number on track goes by the count as it stands', () => [YC.length === 1 && YC[0].startsWith(`Stat change, same result: now ${n + 2} → ${n}`) && c.m.A && a.m.A && c.m.A.v === a.m.A.v, [YC, a.m.A && a.m.A.v, c.m.A && c.m.A.v]]);
  done();
})();
