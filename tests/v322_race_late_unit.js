// 1.106.0 — the race's table never lands under a number already said (the owner's page of Booker in a fresh tab: 29.7, then 32, then 31.1 within 18 s while the game and its clock stood still).
// A stand-in Edge whose table lands late, and evenings (the rows that prove a man) that land late. 1 the table late · 2 the proof late · 3 in the first seconds a page waits and says it once · 4 one number: page, row, saved line, at every step · 5 the one question "is the race in this number"
// v321 (the form that was scored, to the digit) stays as it is: nothing here changes what the table says once it counts.
'use strict';
const fs = require('fs'), path = require('path'), { check, done } = require('./_script'), J = JSON.stringify;
const T = async (name, f) => { let ok = false, d; try { [ok, d] = await f(); } catch (e) { d = String((e && e.stack) || e).slice(0, 700); } check(name, !!ok, d); };
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', mo = n => A[n >> 6] + A[n & 63], K = ['pts', 'reb', 'ast', 'fga'];
(async () => {
  const r = (() => { let x = 777; return () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648; })(), at = () => Math.ceil(r() * 2880), str = (n, w) => { const L = []; for (let c = n; c > 0;) { const q = w ? Math.min(c, 1 + Math.floor(r() * 3)) : 1; L.push([at(), q]); c -= q; } return L.sort((a, b) => a[0] - b[0]).map(([t, q]) => mo(t) + (w ? q : '')).join(''); };
  const LS = require('./_script'), l0 = LS.load; LS.load = (names, st, o = {}) => l0([...new Set([...names, 'sxRtbPut', 'sxRtbIn', 'sxRtbR', 'sxRtbOf', 'sxRtbNo', 'sxRtbP', '~sxRtbOn', '~sxRtbLt', 'sxRtbWait', 'RTB', 'hmPlays', 'hmB', 'sxValP', 'BDL', 'bdSt', '~sxNbM', 'hmSel', 'hmNow', 'hmTG', 'HM'])], st, o);
  const { sim, cut, world, squad, selP, bulk, clock, run } = require('./_live_sum_world'), sp = 'nba', s = sim(sp, { seed: 3 }), P = squad(sp);
  /** The evenings landed: windows j of six (all of them: everybody's season; [0]: the newest fortnight alone). */
  const land = (W, js = [0, 1, 2, 3, 4, 5], days = 14) => { const R = bulk(sp).playerBoxScores, D = k => new Date(clock.T00 - k * 864e5).toISOString().slice(0, 10); if (!W.S.HM.W.get(sp)) W.S.HM.W.set(sp, { w: 7, n: 0, none: 0, cut: null, tap: false, cap: 14 }); for (const j of js) { const i = 2 + 14 * j, w = { from: D(i + days - 1), to: D(i) }; W.S.hmLand(sp, w, { playerBoxScores: R.filter(x => { const d = String(x.dateTime).slice(0, 10); return d >= w.from && d <= w.to; }) }); } };
  const mkW = async (o = {}) => { const W = await world(o.edge ? { store: { edge: { key: `rk_${'aB3_dE5-gH7'.repeat(4).slice(0, 43)}` } } } : {}), S = W.S; W.put = m => { W.at[sp] = cut(s, m); W.list(sp); W.row(sp); }; W.put(o.m || { per: 2, left: 400 }); if (!o.cold) land(W); return W; };
  const nums = (S, ks = K) => P.flatMap(p => ks.map(k => { const z = S.sxEst(selP(sp, p), { stat: k, part: 'full', line: null }); return z && z.live ? z.v : null; }));
  const bare = (S, ks = K) => S.sxRtbNo(() => nums(S, ks)), diff = (a, b) => a.filter((x, i) => x != null && b[i] != null && Math.abs(x - b[i]) > 1e-9).length;
  // the night's table: every man's own past rows, each count at moments of its own (as v321 makes it)
  const W0 = await mkW(), TB = (() => { const S = W0.S, G = new Map(), men = {}; for (const p of P) { men[9000 + P.indexOf(p)] = (S.hmB(sp).P.get(String(p.id)) || [p.n])[0]; for (const x of S.hmPlays(sp, String(p.id)).slice(0, 20)) { const g = G.get(x.gid) || G.set(x.gid, [+String(x.gid).replace(/\D/g, ''), x.t, str(90 + Math.floor(r() * 30), 1).replace(/(..)(\d)/g, (_, a, d) => a + (+d + (r() < 0.5 ? 3 : 0))), []]).get(x.gid), v = K.map(k => +S.sxValP(S.sxStatBy(sp, 'p', null, k, ''), sp, x)); g[3].push([9000 + P.indexOf(p), x.home ? 0 : 1, r() < 0.5 ? 1 : 0, ...v.map((n, i) => str(n, !i))]); } } return { v: 1, season: 2026, at: 1000, left: 0, men, games: [...G.values()].sort((a, b) => b[1] - a[1]), done: [] }; })();
  const M1 = { per: 2, left: 400 }, M2 = { per: 2, left: 330 }, M3 = { per: 3, left: 600 };

  // ---- 1 the table late
  await T('1a a table that lands five seconds after the numbers were said moves none of them while the score stands: every man\'s points, rebounds, assists and shots to the digit as they were', async () => {
    const W = await mkW(), S = W.S, a = nums(S); await run(5000); S.sxRtbIn(TB); S.sxNbM && S.sxNbM.clear(); const b = nums(S), would = diff(a, (() => { const Z = W0.S; Z.sxRtbIn(TB); return nums(Z); })()); return [a.filter(x => x != null).length > 20 && would > 10 && J(a) === J(b) && !!S.RTB.T, [a.filter(x => x != null).length, would, diff(a, b)]]; });
  await T('1b …and with the next basket it is in them, for everyone at once; from then on it stays, score after score', async () => {
    const W = await mkW(), S = W.S; nums(S); await run(5000); S.sxRtbIn(TB); nums(S); W.put(M2); const sc = g => `${g.a.sc}-${g.h.sc}`, g1 = sc(S.hmGames(sp)[0]); const b = nums(S), c = bare(S), n2 = diff(b, c); W.put(M3); const n3 = diff(nums(S), bare(S)); return [n2 > 10 && n3 > 10, [g1, n2, n3]]; });
  await T('1c a table that was there from the first number counts from the first number (nothing is held back where nothing was said without it)', async () => { const W = await mkW(), S = W.S; S.sxRtbIn(TB); const n = diff(nums(S), bare(S)); await run(9000); const n2 = diff(nums(S), bare(S)); return [n > 10 && n2 === n, [n, n2]]; });

  // ---- 2 the proof late: the table is in, the evenings (the rows that say a man there is this man) are not
  await T('2a a fresh tab: the table in, the evenings still to come. Nobody is proven, so the numbers are made without it; the evenings land eight seconds later and the table still counts for nobody while the score stands, though every man is proven now', async () => {
    const W = await mkW({ cold: 1 }), S = W.S; land(W, [0], 3); S.sxRtbIn(TB); const sel = selP(sp, P[0]), p0 = S.sxRtbOf(sel), a = nums(S), a0 = diff(a, bare(S)); await run(8000); land(W); S.sxNbM && S.sxNbM.clear(); const p1 = S.sxRtbOf(sel), b = nums(S), n = diff(b, bare(S)), live = b.filter(x => x != null).length; return [!p0 && !!p1 && a0 === 0 && live > 20 && n === 0, [!!p0, !!p1, a0, live, n]]; });
  await T('2b …it comes in with the next score, and the page, asked the one question, says no before and yes after', async () => {
    const W = await mkW({ cold: 1 }), S = W.S; land(W, [0], 3); S.sxRtbIn(TB); nums(S); await run(8000); land(W); const p = P.find(q => { const z = S.sxEst(selP(sp, q), { stat: 'pts', part: 'full', line: null }); return z && z.live && z.v0 >= 12; }), sel = S.hmSel(sp, String(p.id)), r0 = await W.open(sel, { stat: 'pts' }, 2), on0 = S.sxRtbOn(r0.m), A0 = r0.m.A; W.put(M2); const r1 = await W.open(sel, { stat: 'pts' }, 2), on1 = S.sxRtbOn(r1.m), A1 = r1.m.A, z = S.sxRtbNo(() => S.sxEst(sel, { stat: 'pts', part: 'full', line: null }));
    return [!!A0 && !!A0.live && on0 === false && on1 === true && Math.abs(A1.v - z.v) > 1e-9, [on0, on1, A0 && A0.v, A1 && A1.v, z && z.v]]; });

  // ---- 3 the first seconds
  await T('3a in the first two and a half seconds after a man\'s first number the table may still come in (a page just opened is waiting and has said nothing): landed after one second it counts at once', async () => { const W = await mkW(), S = W.S; nums(S); await run(1000); S.sxRtbIn(TB); const n = diff(nums(S), bare(S)); return [n > 10, n]; });
  await T('3b a page waits for the proof as it waits for the table: the table in, the man not proven, his side\'s evenings short and more to come → it waits, never past 2.5 s; a man who is proven, a side whose evenings are in, a game that isn\'t on: no wait', async () => {
    const W = await mkW({ cold: 1, edge: 1 }), S = W.S; land(W, [0], 3); S.sxRtbIn(TB); const sel = selP(sp, P[0]), can = S.sxRtbWait.length >= 1, short = S.hmTG(sp, String(P[0].tid)).length; S.HM.fly.set('B|nba|x', 1); const w0 = S.sxRtbWait(sel); await run(1500); const w1 = S.sxRtbWait(sel); await run(1200); const w2 = S.sxRtbWait(sel); S.HM.fly.delete('B|nba|x');
    const V = await mkW({ edge: 1 }), Z = V.S; Z.sxRtbIn(TB); Z.HM.fly.set('B|nba|x', 1); const w3 = Z.sxRtbWait(selP(sp, P[0])); return [can && short < 10 && w0 === true && w1 === true && w2 === false && w3 === false, [short, w0, w1, w2, w3]]; });

  // ---- 4 one number
  await T('4 one number at every step: the page, the row of the main screen and the saved line say the same before the table, after it has landed late, and after the next score', async () => {
    const W = await mkW(), S = W.S, bad = [], ps = P.filter(q => { const z = S.sxEst(selP(sp, q), { stat: 'pts', part: 'full', line: null }); return z && z.live; }).slice(0, 4); let n = 0;
    const three = async w => { for (const p of ps) { const sel = S.hmSel(sp, String(p.id)), r0 = await W.open(sel, { stat: 'pts' }, 1), g = S.hmGames(sp)[0], pg = r0.m.A, row = S.sxEst(sel, { stat: 'pts', part: 'full', line: null }), sv = S.sxEst(sel, { stat: 'pts', part: 'full', line: null, gm: g.id, gr: S.hmNow(g) }); n++; if (!pg || !row || !sv || Math.abs(pg.v - row.v) > 1e-9 || Math.abs(sv.v - row.v) > 1e-9) bad.push([w, p.n, pg && pg.v, row && row.v, sv && sv.v]); } };
    await three('before'); await run(4000); S.sxRtbIn(TB); await three('landed'); W.put(M2); await three('next score'); return [ps.length >= 3 && n >= 9 && !bad.length, [n, bad.slice(0, 3)]]; });

  // ---- 5 the one question
  await T('5 sxRtbOn(page): no with no table, no for a side, no before a game, no for a stat the table has nothing of; yes where the strip\'s own number is another one without it', async () => {
    const W = await mkW(), S = W.S; S.sxRtbIn(TB); const p = P.find(q => { const a = S.sxEst(selP(sp, q), { stat: 'pts', part: 'full', line: null }), b = S.sxRtbNo(() => S.sxEst(selP(sp, q), { stat: 'pts', part: 'full', line: null })); return a && b && a.live && Math.abs(a.v - b.v) > 1e-9; }), sel = S.hmSel(sp, String(p.id));
    const yes = S.sxRtbOn((await W.open(sel, { stat: 'pts' }, 2)).m), stl = S.sxRtbOn((await W.open(sel, { stat: 'stl' }, 2)).m), T0 = S.RTB.T; S.RTB.T = null; const none = S.sxRtbOn((await W.open(sel, { stat: 'pts' }, 1)).m); S.RTB.T = T0; return [yes === true && stl === false && none === false && S.sxRtbOn(null) === false && S.sxRtbOn({}) === false, [yes, stl, none]]; });
  done();
})();
