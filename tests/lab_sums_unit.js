// 1.101.0 — numbers of the Stat Explorer that didn't come to their whole (docs/projection-lab/handoff/BLANKS.md, "Numbers that don't add up"). Each check but the guards is wrong on 1.100.0 (RP_FILE=<that copy>).
//  1. esports: maps 1 and 2 are map 1 and map 2 (each had been an average of matches of its own);
//  2. overtime: a sum is its parts there too (points come faster in one than the clock says, rebounds don't, and their sum went by the clock alone);
//  3. college baseball: total bases of the whole game are its singles, doubles, triples and home runs, as its innings' are;
//  4. a number Real's box doesn't have tonight: every part of the game is the one from before the game, as the whole is; and
//  5. the number from before the game is the one that was said before the game (a player with none of it had 1.2 tackles before the start and 4 from the kick-off on).
// Parts whose count tonight isn't known have no number yet: that is a blank, tests/lab_every_number_unit.js. Made-up games only.
'use strict';
const sp = process.argv[2] === '--sport' ? process.argv[3] : '';
if (sp) { // (a sport a process: the made-up worlds hold a clock of their own)
  const L = require('./lab_every_number_unit'), script = require('./_script'), load0 = script.load; if (!/^(?:cs2|mlb|ncaabb)$/.test(sp)) script.load = (n, s, o) => load0([...new Set([...n, ...L.NEED])], s, o);
  (async () => {
    const H = await L.harness(sp, { skip: new Set() }), R = [], up = async n => H.states.find(s => s.name === n).up(), r3 = x => (x == null ? null : +x.toFixed(3));
    const num = async (st, sel, stat, part, lens) => { const q = { stat, part, cw: 'full', line: null, ...(lens ? { lens } : {}) }, M = (await st.open(sel, q)).m, A = (M.part === part && M.A) || (z => (z ? { v: z.v, k: 'pre' } : {}))(st.S.sxLd(sel, q, null, null)) /* (a part the page doesn't offer: no game of the season went to overtime) */; return A.v != null && !/^(?:no|wait)$/.test(A.k) ? { v: A.v, k: A.k, was: A.was } : { v: null, k: A.k }; };
    /* (every page of it opened first: a page whose games are still coming in says so, or stands on the newest few) */
    const calm = async (st, sel, L, lens) => { for (let i = 0; i < 2; i++) for (const [k, p] of L) await num(st, sel, k, p, lens); };
    const adds = async (st, sel, stat, whole, parts, lens) => { await calm(st, sel, [whole, ...parts].map(p => [stat, p]), lens); const W = await num(st, sel, stat, whole, lens), P = []; for (const p of parts) P.push(await num(st, sel, stat, p, lens)); const s = P.every(x => x.v != null) ? P.reduce((a, x) => a + x.v, 0) : null; R.push({ w: 'split', st: st.nm, who: sel.pos || sel.k, stat, lens, whole, v: r3(W.v), s: r3(s), ok: W.v != null && s != null && Math.abs(W.v - s) <= Math.max(0.02, 0.002 * W.v), P: P.map(x => [r3(x.v), x.k]) }); };
    const sum = async (st, sel, stat, part, parts, lens) => { await calm(st, sel, [[stat, part], ...parts.map(([k]) => [k, part])], lens); const W = await num(st, sel, stat, part, lens); let s = 0; for (const [k, n] of parts) { const x = await num(st, sel, k, part, lens); s = x.v == null || s == null ? null : s + n * x.v; } R.push({ w: 'sum', st: st.nm, who: sel.pos || sel.k, stat, part, v: r3(W.v), s: r3(s), ok: W.v != null && s != null && Math.abs(W.v - s) <= Math.max(0.02, 0.002 * W.v) }); };
    if (sp === 'cs2') { const st = await up('before'); st.nm = 'before'; const me = st.sels.find(x => x.k !== 't'), t = st.sels.find(x => x.k === 't'); for (const k of ['kl', 'hs', 'de', 'as']) { await adds(st, me, k, 'm12', ['m1', 'm2']); await adds(st, me, k, 'm13', ['m1', 'm2', 'm3']); } for (const [k, l] of [['tk', 'for'], ['rw', 'against'], ['ttk', 'game']]) { await adds(st, t, k, 'm12', ['m1', 'm2'], l); await adds(st, t, k, 'm13', ['m12', 'm3'], l); } }
    if (sp === 'nba') { const st = await up('before'); st.nm = 'before'; const me = st.sels.find(x => x.k !== 't'), N = L.SUM.hoops.filter(([w]) => /^p|^ra|^sb/.test(w)); for (const [w, ...P] of N) { await sum(st, me, w, 'ot', P); if (w === 'pra') await sum(st, me, w, 'q1', P); } }
    if (sp === 'nba') { const X = require('./_live_sum_world'), me0 = X.squad('nba').find(p => p.pos === 'G'), me = X.selP('nba', me0); X.clock.now = X.clock.T00; const W = await X.world({ ans: p => { const a = X.fxA(p); return a && Array.isArray(a.playerBoxScores) && !/^\/games\//.test(p) ? { ...a, playerBoxScores: [] } : a; } }), S = W.S; W.at.nba = X.cut(X.sim('nba'), { per: 2, left: 6 }); W.list('nba'); W.row('nba'); W.screen('nba'); const get = async k => { let r = await W.open(me, { stat: k, part: 'full', cw: 'full', line: null }, 3); for (let i = 0; i < 12 && r.m.A && (r.m.A.k === 'wait' || r.m.A.hold); i++) r = await W.secs(5); const A = r.m.A || {}, t = S.sxTonight(me, { stat: k }); return { v: r3(A.v), was: r3(A.was), k: A.k, has: t && t.v }; }; R.push({ w: 'first', min: await get('min'), pts: await get('pts') }); }
    if (sp === 'nhl') { const st = await up('before'); st.nm = 'before'; const g = st.sels.find(x => x.pos === 'G'); await sum(st, g, 'sa', 'ot', [['sv', 1], ['ga', 1]]); await sum(st, g, 'sa', 'p1', [['sv', 1], ['ga', 1]]); }
    if (sp === 'mlb') { const st = await up('before'); st.nm = 'before'; const b = st.sels.find(x => x.pos === 'RF'); await sum(st, b, 'hrr', 'ot', [['h', 1], ['r', 1], ['rbi', 1]]); await sum(st, b, 'hrr', 'full', [['h', 1], ['r', 1], ['rbi', 1]]); }
    if (sp === 'ncaabb') { const st = await up('before'); st.nm = 'before'; const b = st.sels.find(x => x.pos === 'C'); for (const [w, ...P] of L.SUM.bb.filter(x => x[0] !== 'hrr')) for (const p of ['full', 'f5', 'ot']) await sum(st, b, w, p, P); await adds(st, b, 'tb', 'full', ['f5', 'l4']); await adds(st, b, 'hr', 'full', ['f5', 'l4']); }
    if (sp === 'ncaabb') { const st = await up('mid'); st.nm = 'mid'; const b = st.sels.find(x => x.pos === 'C'), A = {}; for (const k of ['tb', '1b']) { await num(st, b, k, 'l4'); const x = await num(st, b, k, 'l4'), T = st.S.sxTonight(b, { stat: k, part: 'full' }); A[k] = [x.k, r3(x.v), T && T.v]; } R.push({ w: 'nil', A }); }
    if (sp === 'ncaaf') { const st = await up('before'); st.nm = 'before'; const k = st.sels.find(x => x.pos === 'K'); await sum(st, k, 'kpts', 'ot', [['fgm', 3], ['xpm', 1]]); const a = await num(st, k, 'fgm', 'full'), o = await num(st, k, 'fgm', 'ot'); R.push({ w: 'fg', full: r3(a.v), ot: r3(o.v) }); }
    if (sp === 'nfl') { const a = await up('before'); a.nm = 'before'; const B = {}, men = [['P', 'punt'], ['P', 'puyd'], ['LB', 'tkl'], ['LB', 'solo']]; for (const [pos, k] of men) B[k] = (await num(a, a.sels.find(x => x.pos === pos), k, 'full')).v; const st = await up('mid'); st.nm = 'mid'; for (const [pos, k] of men) { const me = st.sels.find(x => x.pos === pos), W = await num(st, me, k, 'full'), h2 = await num(st, me, k, 'h2'), q3 = await num(st, me, k, 'q3'), q4 = await num(st, me, k, 'q4'); R.push({ w: 'was', stat: k, before: r3(B[k]), now: r3(W.v), k: W.k, ok: W.v != null && Math.abs(W.v - B[k]) < 0.006 }); R.push({ w: 'next', stat: k, full: r3(W.v), h2: [r3(h2.v), h2.k], q: [r3(q3.v), r3(q4.v)], ok: h2.v != null && Math.abs(2 * h2.v - W.v) <= 0.02 * W.v + 0.006 && Math.abs(q3.v + q4.v - h2.v) < 0.006 }); }
      const wr = st.sels.find(x => x.pos === 'WR'), y = await num(st, wr, 'reyds', 'full'), z = await num(st, wr, 'reyds', 'h2'); R.push({ w: 'known', full: y, h2: z, ok: y.k === 'live' && z.k === 'live' && y.v > z.v }); }
    process.stdout.write(`\n@@${JSON.stringify(R)}\n`, () => process.exit(0));
  })().catch(e => { process.stdout.write(`\n@@${JSON.stringify({ crash: String((e && e.stack) || e).slice(0, 600) })}\n`, () => process.exit(0)); });
} else {
  const { check, done } = require('./_script'), cp = require('child_process'), J = JSON.stringify;
  const one = s => new Promise(res => { let b = ''; const c = cp.spawn(process.execPath, [__filename, '--sport', s], { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] }); c.stdout.on('data', d => { b += d; }); c.stderr.on('data', d => { b += d; }); c.on('close', () => { const i = b.lastIndexOf('\n@@'); try { res(JSON.parse(b.slice(i + 3))); } catch { res({ crash: b.slice(-500) }); } }); });
  (async () => {
    const [es, nfl] = await Promise.all([one('cs2'), one('nfl')]), [nba, nhl] = await Promise.all([one('nba'), one('nhl')]), [mlb, cbb, cfb] = await Promise.all([one('mlb'), one('ncaabb'), one('ncaaf')]);
    const ck = (name, R, f, n) => { const L = Array.isArray(R) ? R.filter(f) : [], bad = L.filter(x => !x.ok); check(name, L.length >= n && !bad.length, bad.length ? bad.slice(0, 4) : R.crash || L.slice(0, 2)); };
    ck('1a. a player\'s maps 1-2 and maps 1-3 are the maps added up', es, x => !x.lens, 8);
    ck('1b. a team\'s, its opponents\' and the two together, too', es, x => x.lens, 6);
    ck('2a. basketball: points + rebounds + assists of an overtime are its points, its rebounds and its assists, and so with every such sum', nba, x => x.part === 'ot', 6);
    ck('2b. (guard) as they are of a quarter', nba, x => x.part === 'q1', 1);
    ck('2c. hockey: the shots a goalie faces in an overtime are what they save and what they let in', nhl, x => x.part === 'ot', 1);
    ck('2d. baseball: hits + runs + RBIs of the extra innings', mlb, x => x.part === 'ot', 1);
    ck('2e. (guard) of a period, and of the whole game', [...(nhl.length ? nhl : []), ...(mlb.length ? mlb : [])], x => /^(?:p1|full)$/.test(x.part), 2);
    ck('3a. college baseball: total bases and extra-base hits of the whole game are its hits\' own', cbb, x => x.w === 'sum' && x.part === 'full', 2);
    ck('3b. the whole game\'s is its innings\'', cbb, x => x.w === 'split', 2);
    ck('3c. of the first five innings, and of extra innings', cbb, x => x.w === 'sum' && x.part !== 'full', 4);
    ck('4. nothing known of it tonight: a half and its quarters still to come are the ones from before the game, half of the whole', nfl, x => x.w === 'next', 4);
    ck('5. the number from before the game is the one said before the game', nfl, x => x.w === 'was', 4);
    ck('6. (guard) a number the box has goes on being followed', nfl, x => x.w === 'known', 1);
    /* (its review) */
    { const f = (Array.isArray(nba) ? nba : []).find(x => x.w === 'first'); check('7. a first game: the number from before it a newcomer\'s minutes, and once it is on what is still to come goes by the minutes he gets tonight', !!f && f.min.k === 'live' && f.min.was < 15 && f.min.has >= 8 && f.min.v > f.min.has + 9 && f.pts.v > f.pts.has, f || nba); }
    { const f = (Array.isArray(cbb) ? cbb : []).find(x => x.w === 'nil'); check('8. college\'s total bases, a column that is 0 for everybody: with the plays not read they aren\'t none, and innings still to come have the number from before, as his singles have', !!f && f.A.tb[2] == null && f.A.tb[0] === f.A['1b'][0] && f.A.tb[0] !== 'live', f || cbb); }
    { const f = (Array.isArray(cfb) ? cfb : []).find(x => x.w === 'fg'); ck('9. a college kicker\'s points of an overtime are his field goals\' and his extra points\'', cfb, x => x.part === 'ot', 1); check('9b. …and a field goal is as much a part of an overtime as any other score', !!f && f.ot / f.full > 0.15, f || cfb); }
    done();
  })();
}
