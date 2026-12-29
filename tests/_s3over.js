/* 1.88.0 — a game that is over and in no list of theirs yet, on screen: whatever stat and part is picked, the page says what it came to or that it isn't known, and never an estimate, a lean, a line's side or a bar still to come (a side's passing yards, tackles, saves and fouls stood under "final" as if the game were tomorrow's).
 * The newest past game of a made-up season is taken out of every list and put on the screen as Real's page has it; what it came to is what the page's own chart says of that very game once it is in the lists. M: a file's made(), one with the lists whole, one for the game on screen. */
'use strict';
const cutOf = gid => { const cut = o => { if (Array.isArray(o)) return o.filter(x => !(x && typeof x === 'object' && [x.id, x.gameId, (x.game || {}).id].some(i => String(i) === gid))).map(cut); if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, cut(v)])); return o; }; return cut; };
const LIST = /seasonfeed|schedule|teamstretch|recent/;
/** o: { sp, A, B (two tabs), who: [[page, its position]], answer(path) → Real's, set(fn): B's answers through fn(path, answer), off: it isn't on screen: the day's list has it as over, skip: stats left out, parts: how many parts of each stat } → { n, val, bad, un } */
async function over(o) {
  const { sp, A, B, who, wait, words } = o, K = o.known, had = K ? K.had : new Map(), key = (s, st, l, p) => [s.id, st, l || '', p].join('|'); let gid = K ? K.gid : '';
  const all = s => (s.k === 't' ? ['for', 'against', 'game'] : [null]).flatMap(l => A.S.sxStats(sp, s.k, l, s.pos || '').map(x => [x, l])).filter(([x]) => !(o.skip || []).includes(x.key));
  const PT = x => ['full', ...(x.parts || []).filter(p => !/^(?:ot|so|g)$/.test(p)).slice(0, o.parts ?? 1)];
  if (!K) for (const s of who) for (const [x, l] of all(s)) for (const p of PT(x)) { const r = await A.w.open(s, { stat: x.key, part: p, ...(l ? { lens: l } : {}) }), G = ((r.m.ser || {}).games || []).filter(g => g && g.gid != null); if (!gid) gid = String(G.map(g => [String(g.gid), Date.parse(g.t || g.date || g.d || 0) || +g.t || 0]).sort((a, b) => b[1] - a[1])[0][0]); const g = G.find(g => String(g.gid) === gid); had.set(key(s, x.key, l, p), r.m.st.key !== x.key || r.m.part !== p ? undefined : g ? g.v ?? null : null); }
  const cut = cutOf(gid), box = o.answer(`/games/${gid}/sport/${sp}/stats`), game = o.game ? o.game(gid) : o.answer(`/games/${gid}/sport/${sp}/light`).game, k = `${sp}:${gid}`; o.set((p, a) => (LIST.test(p) ? cut(a) : a));
  if (o.off) { const S = B.S, day = S.hmDay(0), sd = (t, n, id) => ({ id: String(id), k: t.key, n: t.name, sc: +n }); S.HM.L.set(`${sp}|${day}`, { at: Date.now(), day, nt: new Map(), g: [{ id: gid, sp, t: Date.now() - 3 * 36e5, st: 2, per: 'Final', pn: game.period, a: sd(game.awayTeam, game.awayTeamScore, game.awayTeamId), h: sd(game.homeTeam, game.homeTeamScore, game.homeTeamId) }] }); S.HM.lv++; } /* (over tonight, and not the one on screen) */
  else Object.assign(B.S.cur, { sport: sp, gameId: gid, key: k, game, watch: { sport: sp, id: gid }, liveBox: box.playerBoxScores, liveTeamBox: box.gameBoxScore.teamBoxScores, livePeriods: box.gameBoxScore.periods, boxAt: Date.now(), finalBox: k, phase: 'done' });
  const out = { gid, had, n: 0, val: 0, un: [], bad: [] };
  for (const s of who) for (const [x, l] of all(s)) for (const p of PT(x)) {
    const y = had.get(key(s, x.key, l, p)); if (y === undefined) continue; const q = { stat: x.key, part: p, ...(l ? { lens: l } : {}) }; let r = await B.w.open(s, q), first = r; if (o.off) { B.S.sxNwGo(); r = await B.w.settle(); } for (let i = 0; i < 40 && (r.m.tonight || {}).rd; i++) { B.S.sxNwGo(); await wait(8); r = await B.w.settle(); }
    const a = r.m.A || {}, t = r.m.tonight, pj = words(r.part('pj')), ch = r.part('ch'), v = t ? t.v ?? null : null, id = [s.pos || s.key, l || '', x.key, p].join(' '); out.n++; if (/^(?:pre|old|live|bet)$/.test((first.m.A || {}).k)) out.bad.push([id, 'at first', first.m.A.k]);
    if (/^(?:pre|old|live|bet|wait)$/.test(a.k) || /class="(?:pb|bwo|po)\b|>proj</.test(ch) || /Our estimate|no clear lean|now before|on track/i.test(pj)) out.bad.push([id, 'still to come', a.k, pj.slice(0, 90)]); else if (y != null && v == null) out.un.push([id, y, a.k, pj.slice(0, 110)]); else if (y != null && Math.abs(v - y) > 0.051) out.bad.push([id, 'came to', v, y]); else if (v == null && !/is over|None tried/.test(pj)) out.bad.push([id, 'says', pj.slice(0, 90)]); else if (v != null) out.val++;
  }
  return out;
}
/** The checks of a sport, for the files of the pieces: mk(names, on) → a tab (on(path, answer): the lists changed on their way), who: its pages. */
async function finals(T, o) {
  let way = (p, a) => a; const names = ['HM', 'hmDay', 'sxStats', 'sxNwGo', 'sxTonight'], on = (p, a) => way(p, a), set = f => { way = f; }, A = await o.mk(names, on), who = o.who(A), J = JSON.stringify, say = r => [r.gid, r.n, r.val, r.bad.length, r.bad.slice(0, 6), r.un.slice(0, 4)];
  let r = { bad: ['none'], un: [], n: 0, val: 0 }; try { r = await over({ ...o, A, who, set, B: await o.mk(names, on) }); } catch (e) { r.bad = [String(e && e.stack).slice(0, 300)]; }
  await T(`${o.sp} F1. a game that is over, on screen and in no list yet: every number of a side and of its people, whole and by the part, is what it came to or said not to be known; no estimate, no lean and no bar still to come`, () => [!r.bad.length && r.un.length <= (o.lack || 0) && r.val > 30, say(r)]);
  way = (p, a) => a; let z = { bad: ['none'], un: [], n: 0, val: 0 }; try { z = await over({ ...o, A, who: who.slice(0, 1), set, parts: 0, off: 1, known: r.had ? r : null, B: await o.mk(names, on) }); } catch (e) { z.bad = [String(e && e.stack).slice(0, 300)]; }
  await T(`${o.sp} F2. the same where another game is on screen: over by the day's list, from the first look on`, () => [!z.bad.length && z.val > z.un.length, say(z)]); way = (p, a) => a;
}
module.exports = { over, finals };
