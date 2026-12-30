/* 1.93.0 — the supporting stats and "When it came in" without blanks and without a press. The owner, Dec 30 2026: "LOU + AUB game: the supporting stats show question marks. Try your best to piece them together", "When it came in should be filled the same way" and "Nothing in the panel should need a press to load".
 * A made-up college football season (tools/preview/espn.js) told as Real tells it: no play of the six oldest of the ten newest games has a clock, no box has the score as it grew. What is right is counted here by the teller, never by the script.
 *   node tests/v270_when_blank_unit.js        RP_FILE: another copy of the script (every check but the guards is wrong on the one before) */
'use strict';
const X = require('./_sx179.js'), { FX, J, T, words, world, done, wait, LOOK } = X, E = require('../tools/preview/espn.js'), SRC = X.SRC.replace('SX_WH_MS = 1200', 'SX_WH_MS = 30');
const T0 = Date.parse('2026-12-20T18:00:00Z'), NM = ['sxWhR', 'sxWhM', 'sxSupOf', 'sxWgHtml', 'sxWhHtml', 'sxMem', 'sxWhStay', 'S3'].filter(X.has);
async function made(sp, id, o = {}) {
  const g = FX.makeGame({ sport: sp, id, away: FX.TEAMS[sp][0], home: FX.TEAMS[sp][1], T0, deep: true, pieces: true }), L = FX.piecesAll([g]), W = E.world(L), G = new Map(L.map(x => [String(x.id), x])), C = { on: true, real: {} };
  const mine = L.filter(x => [String(x.a.id), String(x.h.id)].includes(String(g.a.id))).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)), old = new Set(mine.slice(4, 10).map(x => String(x.id)));
  const gm = q => { setTimeout(() => { const t = C.on ? W.get(q.url) : null; if (t == null) q.onerror({}); else q.onload({ status: 200, responseText: t, responseHeaders: '', finalUrl: q.url }); }, 1); return { abort() {} }; };
  const told = p => { const Z = G.get(String(p.gameId)), t = /^(\d*):(\d\d)$/.exec(((p.display || {}).clock || {}).time || ''); if (!Z || !t) return p; const s = 900 * p.period - 60 * (+t[1] || 0) - +t[2], n = h => pts(Z.G, h, 0, s + 1); return { ...p, awayTeamScore: n(0), homeTeamScore: n(1) }; }; // (the running score as this game's own plays made it)
  const bare = p => (old.has(String(p.gameId)) ? { ...p, timeRemainingMinutes: 0, timeRemainingSeconds: 0, display: { clock: { period: `Q${p.period}`, time: '' } } } : p);
  const f = (p, ask) => { if (C.real[p]) return C.real[p](); let a = FX.answer([g], p, {}); if (!a || !Object.keys(a).length) return ask(); if (sp === 'ncaaf' && a.plays) a = { ...a, plays: a.plays.map(told).map(bare) };
    const m = /^\/games\/(\d+)\/sport\/ncaaf\/stats/.exec(p), Z = m && G.get(m[1]); if (Z) { a = J(a); a = JSON.parse(a); a.gameBoxScore.periods = [0, 1, 2, 3].map(q => ({ label: ['1st', '2nd', '3rd', '4th'][q], sequence: q + 1, awayTeamScore: pts(Z.G, 0, 900 * q, 900 * q + 900), homeTeamScore: pts(Z.G, 1, 900 * q, 900 * q + 900) })); } return a; };
  const w = await world({ names: [...NM, ...(o.names || [])], gm, src: o.src || SRC, f, ...(o.phone === false ? { phone: false } : {}) });
  const man = (pos, i = 0) => { const p = g.players.filter(x => x.teamId === g.a.id && x.position === pos)[i]; return { k: 'p', sp, id: String(p.id), n: `${p.firstName} ${p.lastName}`, key: g.a.key, tid: String(g.a.id), pos: p.position }; };
  const open = async (sel, q) => { await w.open(sel, q); let r = null; for (let i = 0; i < 60; i++) { await wait(40); r = await w.settle(); const m = r.m; if (!(m.wha && (m.wha.wait || m.wha.busy)) && !(m.sdp && (m.sdp.wait || m.sdp.busy))) break; } return r; };
  return { g, L, W, C, G, mine, old, w, S: w.S, man, open, us: { k: 't', sp, id: String(g.a.id), n: g.a.name, key: g.a.key } };
}
/** A side's points between two seconds of a game, and how they grew: [[the second, what stands], …]. */
const sc = (G, h) => { let s = 0; return G.P.filter(e => e.h === h && (e.td || (e.t === 'fg' && e.ok))).map(e => [e.T, (s += e.td ? 6 + (e.xp ? 1 : 0) : 3)]); };
function pts(G, h, a, b) { return sc(G, h).reduce((t, [T1, s], i, L) => (T1 >= a && T1 < b ? t + s - (i ? L[i - 1][1] : 0) : t), 0); }
const at = c => Math.floor(c / 10000 - 1) * 900 + c % 10000; // (the script's moment → the second of the game)
const rowsOf = (S, m) => { const x = S.sxWhM(m), R = S.sxWhR(x); return R ? R.rows : []; };
const PQ = { q1: [0, 900], h1: [0, 1800] };

(async () => {
  const M = await made('ncaaf', 880771), S = M.S, hOf = Z => (String(Z.h.id) === M.us.id ? 1 : 0), ten = M.mine.slice(0, 10).filter(Z => [0, 1].every(h => pts(Z.G, h, 0, 3600) === Z.G.sc[h])); // (a final no touchdowns and field goals come to isn't one of them)
  { const f = FX.answer([M.g], `/games/${ten[0].id}/sport/ncaaf/stats`, {}), a = ten.filter(Z => M.old.has(String(Z.id))).length; T('0 (guard) the made-up season: six of the ten newest games with no clock on any play, no box with the score as it grew', () => [a === 6 && !(f.stats && f.stats.differential), a]); }

  const line = 3.5, r = await M.open(M.us, { stat: 'pts', lens: 'for', part: 'q1', win: 'l10', line, side: 'o', lineX: true }), rows = rowsOf(S, r.m);
  await T('1 a side\'s points by the quarter: every one of the ten that passed the line has the moment it did, the ones without a clock among them, and none is "not timed"', () => {
    const bad = [], hit = []; for (const Z of ten) { const g = sc(Z.G, hOf(Z)).filter(x => x[0] < 900), w = g.find(x => x[1] > line), y = rows.find(x => String(x.g.gid) === String(Z.id)); if (!y) { bad.push([Z.id, 'no row']); continue; } if (!w) { if (y.hit) bad.push([Z.id, 'hit']); continue; } hit.push(Z.id); if (!y.hit || y.no || y.c == null || at(y.c) !== w[0]) bad.push([Z.id, M.old.has(String(Z.id)) ? 'no clock' : '', w[0], y.c == null ? null : at(y.c), !!y.no]); }
    return [!bad.length && hit.length >= 5 && hit.some(id => M.old.has(String(id))) && !/not timed|isn't known when/.test(r.t), [hit.length, bad, words(r.part('wh')).slice(0, 300)]]; });
  await T('2 the supporting numbers of that quarter are there with nothing tapped: each of the ten games, as counted here, and no "?" and no button', () => {
    const L = S.sxSupOf(r.m), bad = [], n = (Z, k) => (k === 'yds' ? Z.G.n(hOf(Z), 'ruyds', 0, 900) + Z.G.n(hOf(Z), 'pyds', 0, 900) : Z.G.n(hOf(Z), k, 0, 900)), W = L.map(x => x.k).filter(k => /^(?:yds|pyds|ruyds|fd|to)$/.test(k)); for (const k of W) { const x = L.find(y => y.k === k); r.m.cg.forEach((g, i) => { const Z = M.G.get(String(g.gid)), v = x.vals[i], want = n(Z, k); if (v !== want && !(k === 'fd' && goal(Z.G, hOf(Z), 0, 900))) bad.push([k, g.gid, v, want]); }); }
    return [W.length >= 4 && !bad.length && !/data-act="sxSdp"/.test(r.h) && !/means the plays don't say/.test(r.t), [W, bad.slice(0, 8)]]; });
  await T('3 …and none of it costs a read twice, and the other play-by-play is asked one time a game at most', () => { const c = M.w.calls.filter(p => /\/feed\?/.test(p)), s = M.W.asked.filter(u => /summary/.test(u)); return [c.length === new Set(c).size && s.length === new Set(s).size && s.length >= 6 && s.length <= 10, [c.length, s.length]]; });
  await T('4 on a phone "Game by game" and "The lines around it" are open and whole: a row for every game, nothing to press', () => { const h = r.part('wg'); return [(h.match(/<svg/g) || []).length >= 1 && /Game by game/.test(words(h)) && /The lines around it/.test(words(h)) && !/data-act="sxWh[FN]"/.test(h) && !/▸|▾|more game|Show fewer/.test(words(h)) && ten.every(Z => h.includes(`data-g="${Z.id}"`)), [words(h).slice(0, 300), ten.filter(Z => !h.includes(`data-g="${Z.id}"`)).length]]; });

  const y = await M.open(M.us, { stat: 'yds', lens: 'for', part: 'full', win: 'l10', line: 249.5, side: 'o', lineX: true }), yr = rowsOf(S, y.m);
  await T('5 a side\'s yards of the whole game have their moments too, where the card said "Pick a period to see when"', () => { const bad = [], hit = []; for (const Z of ten) { const h = hOf(Z); let s = 0, w = null; for (const e of Z.G.P) { if (e.h !== h || !/^(?:run|pass|sack)$/.test(e.t)) continue; s += e.g; if (s > 249.5) { if (w == null) w = e.T; } else w = null; } const x = yr.find(z => String(z.g.gid) === String(Z.id)); if (!x) { bad.push([Z.id, 'no row']); continue; } if (w == null) continue; hit.push(Z.id); if (x.no || x.c == null || at(x.c) !== w) bad.push([Z.id, w, x.c == null ? null : at(x.c)]); } return [hit.length >= 4 && !bad.length && !/Pick a period/.test(y.t), [hit.length, bad, words(y.part('wh')).slice(0, 200)]]; });

  const wide = await M.open(M.us, { stat: 'pts', lens: 'for', part: 'q1', win: 'szn', line, side: 'o', lineX: true });
  await T('6 the season picked: the rest of the window is read by itself, its moments with it, nothing to press for them', () => { const W = rowsOf(S, wide.m); return [W.length > 10 && W.filter(x => x.hit).every(x => x.S && !x.no) && !/data-act="sxWh"/.test(wide.h), [W.length, W.filter(x => x.hit && (!x.S || x.no)).map(x => x.g.gid)]]; });

  { // (nobody answers for the other play-by-play: what Real's own plays say without a clock)
    const N = await made('ncaaf', 880771); N.C.on = false; const q = await N.open(N.us, { stat: 'pts', lens: 'for', part: 'q1', win: 'l10', line, side: 'o', lineX: true }), R = rowsOf(N.S, q.m);
    await T('7 with no clock to be had anywhere: "by the end of the 1st" for those games, the narrowest that is true, drawn and counted; the others as before', () => { const bad = []; for (const Z of ten) { const w = sc(Z.G, hOf(Z)).find(x => x[0] < 900 && x[1] > line), x = R.find(z => String(z.g.gid) === String(Z.id)); if (!w || !x) continue; if (M.old.has(String(Z.id))) { if (!(x.hit && (x.no ? x.ux != null : at(x.c) >= w[0] && x.by >= 0))) bad.push([Z.id, x.no, x.ux, x.c]); } else if (x.no || at(x.c) !== w[0]) bad.push([Z.id, w[0], x.c]); } return [!bad.length && /by the end/.test(words(q.part('wg'))) && !/not timed/.test(q.t), [bad, words(q.part('wg')).slice(0, 400)]]; }); }
  await T('9 a percentage Real gives as ".0" for a side is one it does not have: no row of it, never "lowest"; a count of 0 stands', () => { const f = require('./_script').load(['sxPctNil']).sxPctNil, L = f([{ label: 'Opponent field goal %', us: '', them: '.0', usRank: null, themRank: 1 }, { label: 'Field goal %', us: '.0', them: '49.6', usRank: 1, themRank: 38 }, { label: 'Steals', us: '0', them: '0', usRank: 9, themRank: 9 }]); return [L.length === 2 && L[0].us === '' && L[0].usRank === null && L[0].them === '49.6' && L[1].them === '0', L]; });
  await T('8 whole words, nothing undefined', () => [![r, y, wide].some(x => LOOK.test(x.t)), [r, y, wide].map(x => (LOOK.exec(x.t) || [])[0])]);
  done();
})();
/** Whether a side scored from inside the ten on & goal in a stretch: the teller counts it a first down, college's box doesn't. */
function goal(G, h, a, b) { return G.P.some(e => e.h === h && e.td && e.ds >= e.y && e.y < 10 && e.T >= a && e.T < b); }
