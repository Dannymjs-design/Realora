/* 1.87.1 — a saved line on a part of a game (1Q, 2nd half, first 6 minutes) or on a side's count (rebounds, corners, shots, yards) says how it came out once its game is over, without its page being opened (the owner, Dec 29 2026: "Fix whsts still missing too").
 *   Before: "result in Saved" on the main screen, "no result yet" in the list, until its page was opened, or for good.
 *   The reads: the game's last box (the main screen's own, once), and, for a part Real's period rows don't say, the game's plays, once, a minute after the final. Every number here is this file's own count from the made-up answers, and every GET is counted.
 * The clock is this file's (it stands at ten in the evening and moves only where a wait is meant), so a slow machine changes nothing. `RP_FILE=<another copy>` runs it against that copy. */
process.env.TZ = 'America/New_York'; const RD = Date, T22 = (() => { const d = new RD(); d.setHours(22, 0, 0, 0); return d.getTime(); })(), R0 = RD.now(); let off = T22 - R0;
globalThis.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } };
const { world, man, side, T, words, wait, FX, G, ALL, J, done, has } = require('./_sx179');
const MIN = 6e4, HOUR = 36e5, sum = L => L.reduce((a, b) => a + b, 0), same = (a, b) => J(a) === J(b), HIDE = 'hide(v) { document.hidden = v; }', NAMES = [HIDE, 'sxSaved', 'sxSvPage', 'sxSvKHist', 'sxKpD', 'hmPump', 'hmOpen', 'hmRegions', 'HM', '~hmSvLack', '~sxNwGo'];

/* ---- tonight's four games, each the two sides' last meeting under tonight's number: the box and the plays of one game */
const PAST = {}, meets = sp => { const g = G[sp], out = []; for (const z of J(FX.answer(ALL, `/teams/${g.a.id}/sport/${sp}/schedule?season=2026`, {})).match(/"gameId":\d+/g) || []) { const id = z.slice(9), f = FX.answer(ALL, `/games/${id}/sport/${sp}/feed?version=2&view=all`, {}); if (f && f.game && f.plays && f.plays.length && !out.some(x => x.id === id)) out.push({ id, f, s: FX.answer(ALL, `/games/${id}/sport/${sp}/stats`, {}) }); } return out; };
const SP = ['nba', 'nhl', 'soccer', 'nfl']; for (const sp of SP) PAST[sp] = meets(sp).find(x => [x.f.game.awayTeamId, x.f.game.homeTeamId].sort().join() === [G[sp].a.id, G[sp].h.id].sort().join() && (sp !== 'nhl' || x.s.gameBoxScore.periods.length >= 3));
const phase = (ph, ago) => { for (const sp of SP) Object.assign(G[sp], { phase: ph, T0: Date.now() - ago }, ph === 'final' ? { fin: { a: PAST[sp].f.game.awayTeamScore, h: PAST[sp].f.game.homeTeamScore } } : {}); };
const TON = /^\/games\/(\d+)\/sport\/(\w+)\/(stats|feed)/, onIt = (p, ask) => { const m = TON.exec(p), g = m && G[m[2]]; if (!g || String(g.id) !== m[1] || !PAST[m[2]] || g.phase !== 'final') return ask(); const x = PAST[m[2]]; return JSON.parse(J(FX.answer(ALL, p.replace(m[1], x.id), {})).replaceAll(String(x.id), String(g.id))); };

/* ---- the lines, and what each came to, counted here */
const box = sp => PAST[sp].s.gameBoxScore, awayIn = (sp, t) => String(PAST[sp].f.game.awayTeamId) === String(t.id), per = (sp, t, L) => sum(box(sp).periods.filter(p => L.includes(p.sequence)).map(p => (awayIn(sp, t) ? p.awayTeamScore : p.homeTeamScore) || 0)), cell = (sp, t, l) => +box(sp).teamBoxScores.find(x => String(x.teamId) === String(t.id)).statValues.find(v => v.label === l).value;
const plays = (sp, f) => PAST[sp].f.plays.filter(f), left = p => p.timeRemainingMinutes * 60 + p.timeRemainingSeconds, pts = p => (p.type === 'FreeThrows' ? +p.metadata.fts.split('/')[0] : /three/.test(p.label) ? 3 : 2);
let at = 0; const row = (sel, stat, line, tw, q = {}, sd = 'o') => ({ ...sel, key: sel.k === 't' ? G[sel.sp][String(G[sel.sp].h.id) === sel.id ? 'h' : 'a'].key : 'X', at: Date.now() - 9 * HOUR + ++at, fs: Date.now() - 9 * HOUR, sd, kd: 'n', ln: line, sw: `${sd === 'o' ? 'Over' : 'Under'} ${line}`, rw: `${sd === 'o' ? 'Over' : 'Under'} ${line} ${tw}`, w: `${line} ${tw}`, tw, q: { stat, ...(sel.k === 't' ? { lens: 'for' } : {}), part: 'full', line, side: sd, win: 'l10', ...q } });
const gm = (sp, sel) => { const g = G[sp], S = [g.a, g.h]; return { id: String(g.id), t: g.T0, me: +(String(g.h.id) === String(sel.k === 't' ? sel.id : sel.tid)), K: S.map(x => x.key), N: S.map(x => x.name), I: S.map(x => String(x.id)) }; };
const LINES = () => { at = 0; const nh = side('nba', true), na = side('nba'), sh = side('soccer', true), sa = side('soccer'), h = side('nhl', true), f = side('nfl', true), p1 = man('nba', 'G', 0, true), p2 = man('nba', 'G'), c = man('nhl', 'C', 0, true), qb = man('nfl', 'QB');
  const L = [ // [the row, what it came to ('?' Real doesn't say it), whether it takes the game's plays]
    [row(nh, 'reb', 40.5, 'REB'), cell('nba', nh, 'reb')],
    [row(na, 'pts', 27.5, 'PTS, 1Q', { part: 'q1' }), per('nba', na, [1])],
    [row(nh, 'pts', 47.5, 'PTS, 2H', { part: 'h2' }, 'u'), per('nba', nh, [3, 4])],
    [row(p1, 'pts', 6.5, 'PTS, 1Q', { part: 'q1' }), sum(plays('nba', p => p.period === 1 && String(p.primaryPlayerId) === p1.id).map(pts)), 1],
    [row(p2, 'pts', 2.5, 'PTS, 1Q first 6m', { part: 'q1', cw: 'f', mnp: 6 }), sum(plays('nba', p => p.period === 1 && left(p) >= 360 && String(p.primaryPlayerId) === p2.id).map(pts)), 1],
    [row(nh, 'reb', 22.5, 'REB, 1H', { part: 'h1' }), '?', 1], // (the made-up plays, as many of Real's, have no rebounds)
    [row(sh, 'cor', 4.5, 'corners'), cell('soccer', sh, 'cor')],
    [row(sh, 'g', 0.5, 'goals, 2H', { part: 'h2' }), per('soccer', sh, [2])],
    [row(sa, 'sh', 3.5, 'shots, 1H', { part: 'h1' }), plays('soccer', p => p.period === 1 && /^(?:Shot|Goal)/.test(p.type) && String(p.teamId) === sa.id).length, 1],
    [row(h, 'sog', 28.5, 'SOG', {}, 'u'), cell('nhl', h, 'sog')],
    [row(c, 'sog', 0.5, 'SOG, 1P', { part: 'p1' }), plays('nhl', p => p.period === 1 && /^(?:ShotOnGoal|Goal)$/.test(p.type) && String(p.primaryPlayerId) === c.id).length, 1],
    [row(f, 'yds', 340.5, 'yards'), cell('nfl', f, 'yds')],
    [row(qb, 'pyds', 80.5, 'pass yds, 1H', { part: 'h1' }), sum(plays('nfl', p => p.period <= 2 && (p.type === 'PassCompleted' || (p.type === 'Touchdown' && p.subType === 'PassCompleted')) && String(p.secondaryPlayerId) === qb.id).map(p => p.distance)), 1]];
  for (const [e] of L) e.gm = gm(e.sp, e); return L; };
const won = (e, v) => (v === '?' ? 'x' : +(e.sd === 'o' ? v > e.ln : v < e.ln));

/* ---- a tab with those lines, its main screen drawn */
const tab = async (rows, o = {}) => { const w = await world({ f: o.f || onIt, names: NAMES, gm: x => { setTimeout(() => x.onload({ status: 200, responseText: '{}', responseHeaders: '', finalUrl: x.url }), 1); return { abort() {} }; } /* (1.88.0: a part Real's plays don't say is looked for in the other play-by-play, which has none of these games: v259_pieces_unit has the ones it tells) */, store: o.store || { sxSaved: rows } }), S = w.S; S.view.sx = { ...S.sxBlank(), hm: true, mode: 'search', q: '', ask: '' }; return { ...w, V: 0,
  main: () => { S.view.sx = { ...S.sxBlank(), hm: true, mode: 'search', q: '', ask: '' }; S.hmOpen(); return words(S.hmRegions().sv || ''); }, list: (q = {}) => { S.view.sx = { ...S.sxBlank(), mode: 'saved', ...q }; return S.sxSvPage(); },
  of: re => w.calls.filter(p => TON.test(p) && re.test(p)) }; };
/** drawn and its queue turned until nothing of it is under way and nothing new was asked for a while; the most of the plays asked at one time */
const run = async (w, draw = () => w.main(), n = 260) => { let still = 0, c = -1, most = 0; for (let i = 0; i < n && still < 24; i++) { draw(); w.S.hmPump(); most = Math.max(most, [...w.S.HM.fly.keys()].filter(k => k[0] === 'V').length); const k = w.calls.length; still = k === c && !w.S.HM.fly.size ? still + 1 : 0; c = k; await wait(12); } return most; };
const uniq = L => new Set(L).size === L.length, id = sp => String(G[sp].id), out = w => w.S.sxSaved().map(e => [e.rw, (e.gm || {}).v ?? null, (e.gm || {}).r ?? null]);

(async () => {
  phase('final', 5 * HOUR); const L = LINES(), W = await tab(L.map(x => x[0])), most = await run(W), O = out(W);
  await T('1. the made-up games tell all of it: every line has a count of this file\'s own, some over, some under', async () => [L.every(([, v]) => v === '?' || Number.isFinite(v)) && new Set(L.map(([e, v]) => won(e, v))).size === 3, L.map(([e, v]) => [e.rw, v])]);
  for (const [i, [e, v]] of L.entries()) await T(`1. ${e.n} ${e.rw}: ${v === '?' ? 'Real doesn\'t say it, no result' : `ended with ${v}`}, with no page opened`, async () => [same(O[i].slice(1), [v === '?' ? null : v, won(e, v)]), O[i]]);
  await T('2. each game\'s box once, its plays once, and nothing else of a game', async () => [SP.every(sp => W.of(new RegExp(`/${id(sp)}/`)).length === 2) && uniq(W.of(/./)) && W.of(/./).length === 8 && W.of(/\/feed/).every(p => /\/feed\?version=2&view=all/.test(p)) && !W.calls.some(p => /plays\/recent/.test(p)), W.of(/./)]);
  await T('2. the plays one game at a time, each behind its own box', async () => [most === 1 && SP.every(sp => { const x = W.of(new RegExp(`/${id(sp)}/`)); return /stats/.test(x[0]) && /feed/.test(x[1]); }), [most, W.of(/./)]]);
  {
    const list = words(W.list()), m = W.main(), n0 = W.calls.length; for (let i = 0; i < 6; i++) { W.main(); W.list(); W.S.hmPump(); await wait(8); }
    await T('3. the Saved list says each the same way: how many it came to, or that Real doesn\'t say it', async () => [L.every(([e, v]) => list.includes(v === '?' ? 'Real doesn\'t say it' : `ended with ${v}`)) && (list.match(/ended with/g) || []).length === L.filter(x => x[1] !== '?').length && !/no result yet|being read|stopped early/.test(list), list]);
    await T('3. the main screen says no "result in Saved", and what it says is the list\'s own', async () => [m.length > 20 && !/result in Saved|no result yet|being read/.test(m) && /ended with \d|Real doesn't say it/.test(m), m]);
    await T('3. looked at again, on both: nothing is read', async () => [W.calls.length === n0, W.calls.slice(n0)]);
    // a page of the same line says the same number, and reads the game no more
    const [e, v] = L[3]; W.S.view.sx = { ...W.S.sxBlank(), mode: 'p', sel: man('nba', 'G', 0, true), stat: 'pts', part: 'q1', back: {} }; let r = await W.settle(); for (let i = 0; i < 12; i++) { if (W.S.sxNwGo) W.S.sxNwGo(); await wait(10); } r = await W.settle();
    await T('3. his own page, opened then, reads nothing more of that game', async () => [W.of(/./).length === 8 && (!r.m.tonight || r.m.tonight.v == null || r.m.tonight.v === v), [e.rw, v, r.m.tonight, W.of(/./)]]);
    // what is kept and sent: today's own fields, no new one
    const D = W.S.sxSaved().map(x => W.S.sxKpD(x)), OK = ['id', 't', 'me', 'K', 'N', 'I', 'sc', 'xt', 'f', 'u', 'v', 'lv', 'r', 'dn', 'rt'];
    await T('3. what is kept, and what goes to his other devices, has no field it didn\'t have', async () => [D.every((d, i) => d && Object.keys(d.gm).every(k => OK.includes(k)) && Object.keys(W.S.sxSaved()[i].gm).every(k => OK.includes(k)) && d.gm.r === won(L[i][0], L[i][1])), D.map(d => d && d.gm)]);
    const kept = JSON.parse(J(W.S.sxSaved())), hp = W.S.gv ? W.S.gv('hm:p', null) : null, w2 = await tab(null, { store: { sxSaved: kept, ...(hp ? { 'hm:p': hp } : {}) } }); await run(w2); w2.list(); await run(w2, () => w2.list(), 40);
    await T('4. after a reload: the results are there, and no plays are read again', async () => [same(out(w2), O) && w2.of(/\/feed/).length === 0, [out(w2), w2.of(/./)]]);
    off += 24 * HOUR; const w3 = await tab(null, { store: { sxSaved: kept, ...(hp ? { 'hm:p': hp } : {}) } }); for (const sp of SP) G[sp].phase = 'pre', G[sp].T0 = Date.now() + 40 * HOUR; await run(w3, () => w3.list({ hi: 1 })); const h = words(w3.list({ hi: 1 }));
    await T('4. the next day they are in History, said the same, and nothing of those games is read but each final box once more (1.91.0: a count a scorer changed since)', async () => [(h.match(/ended with/g) || []).length === L.filter(x => x[1] !== '?').length && /No result/.test(h) && /Real doesn't say it/.test(h) && (R => R.length <= 3 && new Set(R).size === R.length && R.every(p => /\/stats$/.test(p)))(w3.of(/./)), [h, w3.of(/./)]]); off -= 24 * HOUR;
  }
  {
    phase('final', 5 * HOUR); const h = await tab(LINES().map(x => x[0])); h.S.hide(true); await run(h, () => h.main(), 30); h.list(); h.S.hmPump(); await wait(20); await T('5. a hidden tab reads nothing', async () => [h.of(/./).length === 0, h.calls]);
  }
  {
    // the minute after the final, and only the game a line needs
    phase('final', 2 * HOUR); const e = LINES()[3][0], w = await tab([e]); await run(w); const n1 = [w.of(/\/stats/).length, w.of(/\/feed/).length], s1 = w.main(); off += 61e3; await run(w);
    await T('6. a game just over: its box at once, its plays a minute later ("being read" until then), and no other game\'s plays', async () => [same(n1.slice(1), [0]) && w.of(new RegExp(`/${id('nba')}/.*/stats|/${id('nba')}/sport/nba/stats`)).length === 1 && w.of(/\/feed/).length === 1 && w.of(/\/feed/)[0].includes(`/${id('nba')}/`) && /being read/.test(s1) && /ended with/.test(w.main()), [n1, s1, w.main(), w.of(/./)]]);
  }
  {
    // no answer for the plays: asked again, further and further apart, four times an evening at most; never "Real doesn't say it"
    phase('final', 5 * HOUR); const e = LINES()[3][0], w = await tab([e], { f: (p, ask) => (/\/feed\?/.test(p) && TON.test(p) ? null : onIt(p, ask)) }); for (let i = 0; i < 9; i++) { await run(w, undefined, 60); off += 5 * MIN; } const n = w.of(/\/feed/).length;
    await T('6. no answer for the plays: four asks an evening at most, and the line has no result yet', async () => [n >= 2 && n <= 4 && w.S.sxSaved()[0].gm.r === undefined && !/Real doesn't say it/.test(words(w.list())), [n, out(w), w.main()]]);
  }
  {
    // plays that don't come to his box: no number out of them
    phase('final', 5 * HOUR); const p1 = man('nba', 'G', 0, true), w = await tab([LINES()[3][0]], { f: (p, ask) => { const a = onIt(p, ask); if (/\/stats/.test(p) && p.includes(id('nba'))) { const v = a.playerBoxScores.find(x => String(x.playerId) === p1.id).statValues.find(x => x.label === 'pts'); v.value = String(+v.value + 20); } return a; } }); await run(w); const n = w.calls.length; off += 10 * MIN; await run(w, undefined, 40);
    await T('6. plays that don\'t come to his box line: "Real doesn\'t say it", no number, and not asked again', async () => [out(w)[0][2] === 'x' && out(w)[0][1] == null && /Real doesn't say it/.test(w.main()) && w.of(/\/feed/).length === 1 && w.of(/\/stats/).length === 1, [out(w), w.main(), w.calls.slice(n)]]);
  }
  {
    // nights the panel was shut: eight games of the last weeks with a line that never came out
    phase('pre', -30 * HOUR); const t = side('nba'), M = meets('nba').sort((a, b) => (b.f.plays[0].id > a.f.plays[0].id ? 1 : -1)).slice(0, 8), rows = M.map((x, i) => { const g = x.f.game, S = [g.awayTeamId, g.homeTeamId], me = +(String(S[1]) === t.id), when = Date.now() - (30 + 24 * i) * HOUR; return { ...row(t, 'reb', 40.5, 'REB'), at: when - i, gm: { id: x.id, t: when, me, K: ['AAA', 'BBB'], N: ['A', 'B'], I: S.map(String), sc: [g.awayTeamScore, g.homeTeamScore], xt: x.s.gameBoxScore.periods.length > 4, f: when + 3 * HOUR } }; });
    const w = await tab(rows); await run(w, () => w.list({ hi: 1 })); const b = w.of(/\/stats/), g1 = b.length, res = () => new Map([...w.S.sxSaved(), ...w.S.sxSvKHist(Date.now())].map(e => [e.gm.id, e.gm.v])), r1 = res();
    await T('7. lines of nights gone by: six games an evening at most, each one\'s box once, no plays where the box says it', async () => [g1 === 6 && uniq(b) && w.of(/\/feed/).length === 0, b]);
    await T('7. …and each says the box\'s own number', async () => { const got = M.filter(x => r1.get(x.id) != null); return [got.length === 6 && got.every(x => r1.get(x.id) === +x.s.gameBoxScore.teamBoxScores.find(y => String(y.teamId) === t.id).statValues.find(v => v.label === 'reb').value), [...r1]]; });
    off += 24 * HOUR; await run(w, () => w.list({ hi: 1 })); await T('7. the next evening the two left', async () => [w.of(/\/stats/).length === 8 && uniq(w.of(/\/stats/)) && [...res().values()].every(v => v != null), w.of(/./)]); off -= 24 * HOUR;
  }
  {
    // in play: what the box says, and no read but that box, three quarters of a minute apart (moved: the owner, Dec 31 2026: "Then find and fix other slow spots")
    phase('live', 70 * MIN); const e = LINES().map(x => x[0]).filter(x => x.sp === 'nba'), w = await tab(e); await run(w); const B = FX.answer(ALL, `/games/${G.nba.id}/sport/nba/stats`, {}).gameBoxScore, s = words(w.list()), reb = B.teamBoxScores.find(x => String(x.teamId) === e[0].id).statValues.find(v => v.label === 'reb').value, q1 = B.periods[0].awayTeamScore, n = w.of(/./).length; off += 90e3; await run(w); const n2 = w.of(/./).length; off += 31e3; await run(w);
    await T('8. in play a side\'s rebounds and its points of a quarter that is over are said out of the box', async () => [s.includes(`${reb} so far`) && new RegExp(`ended with ${q1}\\b`).test(s) && !/result in Saved/.test(w.main()), [reb, q1, s]]);
    await T('8. …the box alone, three quarters of a minute apart at least, and no plays', async () => [n === 1 && n2 === 2 && w.of(/./).length === 2 && w.of(/\/feed/).length === 0, w.of(/./)]);
  }
  /* ---- 1.87.1, the last looks: a page and a kept line that say the same */
  const pg = async (w, e, q = {}) => { w.S.view.sx = { ...w.S.sxBlank(), mode: e.k, sel: { k: e.k, sp: e.sp, id: e.id, n: e.n, key: e.key, tid: e.tid, pos: e.pos }, back: {}, ...e.q, ...q }; let r = await w.settle(); for (let i = 0; i < 8 || (i < 200 && r.m && r.m.tonight && r.m.tonight.rd); i++) { if (w.S.sxNwGo) w.S.sxNwGo(); await wait(8); r = await w.settle(); } return r; }; // (as long as the page says its box is being read: never by the machine's speed)
  {
    // 9. a game that is over and not the one on screen: its page says the final number, from the box the main screen read, or from that box once
    phase('final', 5 * HOUR); const L = LINES(), W9 = L.filter(([e]) => /^(?:reb|cor|sog|yds)$/.test(e.q.stat) && e.q.part === 'full'), p1 = man('nba', 'G', 0, true), pb = PAST.nba.s.playerBoxScores.find(b => String(b.playerId) === p1.id), pl = [row(p1, 'pts', 4.5, 'PTS'), +pb.statValues.find(v => v.label === 'pts').value], w = await tab(L.map(x => x[0])); await run(w); const n = w.of(/./).length;
    for (const [e, v] of [...W9, pl]) { const r = await pg(w, e), P = words(r.part('pj')); await T(`9. ${e.n} ${e.rw}: the page says ${v}, and has a bar for it`, async () => [r.m.tonight && r.m.tonight.v === v && r.m.tonight.fin === 1 && new RegExp(`^Final .*\\b${v}\\b`).test(P) && /\bfinal\b/.test(words(r.part('ch'))), [v, r.m.tonight, P]]); }
    await T('9. …and none of those pages reads a game again', async () => (L => [!L.length && n === 8, L])(w.of(/./).slice(n).filter(p => !/\/feed\?/.test(p) /* (1.93.0: the plays of its past games the page reads by itself) */)));
    const far = await pg(w, W9[0][0], { aft: 1 }); await T('9. a page opened for a game still to come keeps its projection', async () => [!far.m.tonight && !/^Final/.test(words(far.part('pj'))), [far.m.tonight, words(far.part('pj'))]]);
    const one = await tab([]); one.main(); await run(one, () => {}, 6); const a = await pg(one, W9[0][0]), b = await pg(one, pl[0]); await T('9. nothing kept and nothing read before: that box, once, for the side and for its player', async () => [a.m.tonight && a.m.tonight.v === W9[0][1] && b.m.tonight && b.m.tonight.v === pl[1] && one.of(new RegExp(`/${id('nba')}/`)).length === 1 && /\/stats/.test(one.of(new RegExp(`/${id('nba')}/`))[0]), [a.m.tonight, b.m.tonight, one.of(/./)]]);
    const no = await tab([], { f: (p, ask) => (TON.test(p) && p.includes(`/${id('nba')}/`) ? null : onIt(p, ask)) }); no.main(); await run(no, () => {}, 6); let r = await pg(no, W9[0][0]); for (let i = 0; i < 3; i++) r = await pg(no, W9[0][0]); await T('9. Real doesn\'t answer for it: asked once, no number made up', async () => [no.of(new RegExp(`/${id('nba')}/`)).length === 1 && (!r.m.tonight || r.m.tonight.v == null), [no.of(/./), r.m.tonight]]);
  }
  {
    // 10. a part that is over is on track for nothing, whatever page was opened before
    phase('live', 70 * MIN); const L = LINES().map(x => x[0]), w = await tab(L); await run(w); const P = L.filter(e => /^(?:q1|h1|p1)$/.test(e.q.part)); for (const e of P) await pg(w, e); await run(w, () => w.list(), 40); const s = words(w.list()), rows = s.split(/That part is over/).slice(0, -1).map(x => x.slice(-70));
    await T('10. "That part is over" has no projection over it', async () => [rows.length === P.length && rows.every(x => !/\bproj \d|on track/.test(x)), rows]);
    await T('10. …and a line whose part is on, or the whole game\'s, still has one', async () => [/on track \d/.test(s), s.slice(0, 400)]);
  }
  {
    // 11. a line kept on a finished game's page is for the next game: that page says nothing of it, the list has it under that game
    phase('final', 5 * HOUR); const x = G.nba, p = man('nba', 'G', 0, true), e = row(p, 'pts', 4.5, 'PTS'); e.gm = { ...gm('nba', p), id: '880777', t: Date.now() + 45 * HOUR, K: ['RIV', 'DUN'] }; const w = await tab([e]); await run(w); const s = words(w.list());
    Object.assign(w.S.cur, { sport: 'nba', gameId: String(x.id), key: `nba:${x.id}`, watch: { id: x.id, sport: 'nba' }, game: { ...PAST.nba.f.game, id: x.id, sport: 'nba', status: 'final', isClosed: true, periodName: 'Final', dateTime: new Date(Date.now() - 5 * HOUR).toISOString() }, phase: 'done', preds: {}, data: null }); const P = words((await pg(w, e)).part('pj'));
    await T('11. "Final … won" and no "Waiting for its box score" of another game\'s line', async () => [/^Final .* Over 4\.5 won/.test(P) && !/Waiting|Saved/.test(P) && /Over 4\.5 PTS RIV at DUN/.test(s), [P, s]]);
  }
  done();
})();
