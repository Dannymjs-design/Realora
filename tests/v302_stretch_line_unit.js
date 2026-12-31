// The stretch line (the owner, Dec 31 2026: "use each player's own pattern inside each quarter or period (first and last 6 minutes, down to 3) … average, attempts, and whether he's usually on the floor then … show the
// game counts"): under the chart of a player's page, his own average, tries and floor share in the stretch being played and the next one, or in the stretch picked; always with the count of games, nothing under 5
// games, nothing read for it, no number moved by it. Every count here is this file's own, from the made-up feeds in Real's shapes. RP_FILE=<another copy of the script> runs it against that one.
'use strict';
const LS = require('./_script'), load0 = LS.load; let MIN = null, OFF = false;
globalThis.__v302min = (sel, q) => (MIN ? MIN(sel, q) : undefined);
LS.load = (names, st, o = {}) => load0([...new Set([...names, '~sxStOf', '~sxStHtml', '~sxStTop', '~sxEst'])], st, o.src ? { ...o, src: o.src.replace('  function sxSeries(sel, q) {', '  function sxSeries(sel, q) { const x302 = q && q.stat === \'min\' ? globalThis.__v302min(sel, q) : undefined; if (x302 !== undefined) return x302; return sxSeries302(sel, q); }\n  function sxSeries302(sel, q) {').replace('  function sxStHtml(m) {', OFF ? '  function sxStHtml(m) { return \'\'; }\n  function sxStHtml302(m) {' : '  function sxStHtml(m) {').replace('  function sxStTop(m) {', OFF ? '  function sxStTop(m) { return \'\'; }\n  function sxStTop302(m) {' : '  function sxStTop(m) {').replace('  function sxStLoad(m) {', OFF ? '  function sxStLoad(m) { return null; }\n  function sxStLoad302(m) {' : '  function sxStLoad(m) {') } : o);
const { LG, G, sim, cut, world, run, words, selT, selP, squad, fxA } = require('./_live_sum_world'); for (const g of Object.values(G)) g.whole = 1;
let n = 0, bad = 0; const ok = (c, w) => { n++; if (!c) { bad++; console.log('WRONG', w); } }, J = JSON.stringify;
const top = r => words(r.part('sl')), line = r => words((r.part('cp').match(/<div class="sxstl"[\s\S]*$/) || [''])[0]), Q = (stat, part, cw, mn) => ({ stat, ...(part ? { part, cw, mn, mnp: mn, mng: mn } : {}) });
/** By hand: his baskets (or his shots) a game in minutes a..b of a period, over the games of his log; from each game's own feed. */
const hand = (sp, p, per, a, b, types, last) => { const L = (fxA(`/players/${p.id}/sport/${sp}/seasonfeed?season=2026&limit=200`).playerBoxScores || []).filter(x => !x.didNotPlay).sort((x, y) => (x.dateTime < y.dateTime ? 1 : -1)).slice(0, last || 99), len = LG[sp].len; let t = 0; for (const g of L) for (const x of (fxA(`/games/${g.gameId}/sport/${sp}/feed?version=2&view=all&viewFrame=default`) || {}).plays || []) { if (String(x.primaryPlayerId) !== String(p.id) || x.period !== per || !types.includes(x.type)) continue; const e = (len - (x.timeRemainingMinutes * 60 + x.timeRemainingSeconds)) / 60, mnt = Math.min(len / 60, Math.max(1, Math.ceil(e - 1e-9))); if (mnt > a && mnt <= b) t++; } return { avg: t / L.length, n: L.length }; };

(async () => {
  const p = squad('nba')[0], sel = selP('nba', p), s = sim('nba', { seed: 1 });
  { // 1: his game is on, 8:20 left in the 2nd quarter: the stretch on now and the next one, counted by hand
    const W = await world(); W.at.nba = cut(s, { per: 2, left: 500 }); W.list('nba'); W.row('nba');
    const h1 = hand('nba', p, 2, 0, 6, ['FieldGoalMade']), h2 = hand('nba', p, 2, 6, 12, ['FieldGoalMade']), sh = hand('nba', p, 2, 0, 6, ['FieldGoalMade', 'FieldGoalMissed'], 10);
    let r = await W.open(sel, Q('fgm'), 1); ok(line(r) === '' && top(r) === '' && /<div class="sxstl top">\u00a0<\/div>/.test(r.part('sl')), `1a nothing said while it isn't held, its one line's room kept under the strip: "${line(r)}" ${r.part('sl')}`);
    r = await W.secs(16); const two = line(r); ok(two.includes(`Now · First 6m of 2Q: ${h1.avg.toFixed(1)} field goals made a game (${h1.n} games)`) && two.includes(`Next · Last 6m of 2Q: ${h2.avg.toFixed(1)} field goals made a game (${h2.n} games)`), `1f by itself on the whole game's page in play, now and next: "${two}" (by hand ${h1.avg.toFixed(1)}, ${h2.avg.toFixed(1)})`);
    ok(two.includes(` · ${sh.avg.toFixed(1)} shots (10)`), `1f2 and his tries, of the ten games whose feeds it read: "${two}"`); ok(top(r) === `Now · First 6m of 2Q: ${h1.avg.toFixed(1)} field goals made a game (${h1.n} games)`, `1f3 under the strip, the stretch on now in one line: "${top(r)}"`);
    { const F = W.calls.map(c => c.p).filter(x => /\/feed/.test(x) && !x.includes(`/games/${s.id}/`)), O = W.calls.map(c => c.p).filter(x => /plays\/recent/.test(x)); ok(new Set(F).size === F.length && F.length <= 14 && O.length <= 2, `1f4 its reads: the newest ten games' feeds and the last meetings' at the most, each once, his own plays: ${F.length} feeds, ${O.length} own ${J(F.map(x => x.slice(7, 17)))}`); }
    r = await W.open(sel, Q('fgm', 'q2', 'f', 6), 14); const one = line(r);
    ok(one.startsWith(`First 6m of 2Q: ${h1.avg.toFixed(1)} field goals made a game (${h1.n} games)`) && !/Now|Next/.test(one), `1c the stretch picked, by hand ${h1.avg.toFixed(1)} of ${h1.n}: "${one}"`);
    ok(one.includes(` · ${sh.avg.toFixed(1)} shots (10)`), `1d his tries in it, of the ten games whose feeds are read, said so; by hand ${sh.avg.toFixed(1)}: "${one}"`); ok(!/on the floor/.test(one), `1e no floor share where no minutes by the stretch are held: "${one}"`);
    { const c0 = W.calls.length; for (const [pt, cw, mn] of [['q3', 'l', 3], ['q4', 'f', 4], ['q1', 'm', 2]]) { W.S.sxStHtml({ ...r.m, part: pt, cw, mn }); W.S.sxStTop({ ...r.m, part: pt, cw, mn }); } await run(3000); const X = W.calls.slice(c0).map(c => c.p).filter(x => !/\/games\/\d+\/sport\/nba\/(?:light|stats)/.test(x)); ok(!X.length, `1b drawing the line asks Real for nothing, whatever stretch: ${J(X)}`); }
    r = await W.open(sel, Q('fgm'), 3);
    ok((r.part('cp').match(/<div class="sxstl"/g) || []).length === 1 && (r.part('sl').match(/<div class="sxstl top"/g) || []).length === 1 && !['hd', 'pj', 'in', 'st', 'an', 'ln', 'fl', 'cw', 'lf', 'kp', 'ch', 'su'].some(k => r.part(k).includes('sxstl')), '1g one under the strip and one under the caption, nowhere else');
    // 2: the floor share, from the minutes by the stretch where they are held (a stand-in: 4.5 of 6 minutes over 14 games); under 5 games none
    MIN = (sl, q) => ({ st: 'ok', part: q.part, cw: q.cw, kind: 'n', games: Array.from({ length: 14 }, (_, i) => ({ gid: `m${i}`, v: i % 2 ? 4 : 5, mi: 1 })), have: 14, busy: 0 }); r = await W.open(sel, Q('fgm', 'q2', 'f', 6), 3); ok(/ · on the floor 75% of it \(14\)$/.test(line(r)), `2a "${line(r)}"`);
    MIN = (sl, q) => ({ st: 'ok', part: q.part, cw: q.cw, kind: 'n', games: Array.from({ length: 4 }, (_, i) => ({ gid: `m${i}`, v: 5 })), have: 4, busy: 0 }); r = await W.open(sel, Q('fgm', 'q2', 'f', 6), 3); ok(line(r) !== '' && !/on the floor/.test(line(r)), `2b four games of minutes: "${line(r)}"`); MIN = null;
    // 3: nothing under five games: against one opponent
    r = await W.open(sel, { ...Q('fgm', 'q2', 'f', 6), opp: 'h2h' }, 8); const k = r.m.ser && r.m.ser.games ? r.m.ser.games.filter(g => g && g.v != null).length : -1; ok(k >= 0 && k < 5 && line(r) === '', `3a ${k} games against him: "${line(r)}"`);
    // 4: down to 3 minutes; a side's page, a yes / no and a percentage have none
    r = await W.open(sel, Q('fgm', 'q2', 'l', 3), 8); const h3 = hand('nba', p, 2, 9, 12, ['FieldGoalMade']); ok(line(r).startsWith(`Last 3m of 2Q: ${h3.avg.toFixed(1)} field goals made a game (${h3.n} games)`), `4a "${line(r)}" (by hand ${h3.avg.toFixed(1)})`);
    r = await W.open(selT('nba', 0), { stat: 'pts', lens: 'for', part: 'q2', cw: 'f', mn: 6, mnp: 6, mng: 6 }, 8); ok(line(r) === '', `4b a side: "${line(r)}"`);
    for (const st of ['dd', 'fgp']) { r = await W.open(sel, Q(st, 'q2', 'f', 6), 6); ok(line(r) === '', `4c ${st}: "${line(r)}"`); }
    // 5: at the break the next stretch alone; once the game is over none
    W.at.nba = cut(s, { per: 2, left: 0, pn: 'Halftime' }); W.list('nba'); W.row('nba'); r = await W.open(sel, Q('fgm'), 6); ok(/^Next · First 6m of 3Q: /.test(line(r)) && !/Now/.test(line(r)), `5a at the half: "${line(r)}"`);
  }
  { // 6: no number moves, and nothing above the chart: the same page with the line cut out
    const mk = async off => { OFF = off; const W = await world(); OFF = false; W.at.nba = cut(s, { per: 2, left: 500 }); W.list('nba'); W.row('nba'); const r = await W.open(sel, Q('fgm', 'q2', 'f', 6), 14); return { r, W, e: W.S.sxEst ? W.S.sxEst(sel, r.m.q) : null }; }, A = await mk(false), B = await mk(true);
    ok(line(A.r) !== '' && line(B.r) === '' && !B.r.part('sl').includes('sxstl'), `6a the line is there, and cut out: "${line(A.r)}" "${line(B.r)}" "${B.r.part('sl')}"`);
    ok(['hd', 'pj', 'in', 'st', 'an', 'ln', 'fl', 'cw', 'lf', 'kp', 'ch', 'su', 'wh', 'av'].every(k => A.r.part(k) === B.r.part(k)) && A.r.part('cp').replace(/<div class="sxstl"[\s\S]*?<\/div><\/div>/, '') === B.r.part('cp'), '6b every other part of the page to the letter');
    ok(J(A.e) === J(B.e) && J(A.r.m.A) === J(B.r.m.A) && J(A.r.m.tonight) === J(B.r.m.tonight), '6c the estimate, the strip\'s number and tonight\'s the same');
    { const b = new Set(B.W.calls.map(c => c.p)), a = new Set(A.W.calls.map(c => c.p)), X = [...a].filter(x => !b.has(x)); ok([...b].every(x => a.has(x)) && X.every(x => /\/feed\?|plays\/recent/.test(x)) && X.length <= 15, `6d every read of the page's own still made; the line's own are feeds and his plays alone: ${J(X.map(x => x.slice(0, 40)))}`); }
  }
  { // 7: hockey: goals with shots on goal, no ice time; the line never breaks a page of another sport
    const W = await world(), sk = sim('nhl', { seed: 1 }), c = squad('nhl').find(x => x.pos !== 'G'); W.at.nhl = cut(sk, { per: 2, left: 700 }); W.list('nhl'); W.row('nhl'); const r = await W.open(selP('nhl', c), Q('g', 'p2', 'f', 10), 14), t = line(r);
    ok(t === '' || (/^First 10m of 2P: [\d.]+ goals a game \(\d+ games\)/.test(t) && !/floor|ice/.test(t) && +/\((\d+) games\)/.exec(t)[1] >= 5), `7a "${t}"`);
    for (const sp of ['nfl', 'soccer', 'ncaam']) { const V = await world(), x = sim(sp, { seed: 1 }); V.at[sp] = cut(x, { per: 1, left: LG[sp].len / 2 }); V.list(sp); V.row(sp); let e = ''; try { const q = await V.open(selP(sp, squad(sp)[0]), {}, 8); void line(q); } catch (err) { e = String(err); } ok(!e, `7b ${sp}: ${e}`); }
  }
  console.log(`v302_stretch_line: ${n} checks, ${bad} wrong`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e); process.exit(1); });
