// tests/_sby_replay.js (1.95.0): one made-up NBA evening played through both sources at once, a look every five seconds, with either of them broken at will: what stands on the main screen at each look, beside what was true then.
// Two games tip together (wall seconds from the tip; the game clock runs three times as fast): Q1 0-240, a break to 270, Q2 to 510, the half to 570, Q3 to 810, a break to 840, Q4 to 1080; the second game goes on: a break to 1110,
// overtime to 1210. Real says "final" 20 s after the end, theirs 30 s after it (as of their own lag). A player's numbers grow with the share of the game played; Real tells them as they are, theirs as they were `lag` ago.
'use strict';
const { night } = require('./_sby');
const T = '2026-12-23', TIP = Date.parse(`${T}T23:00:00Z`), ord = n => ['', '1st', '2nd', '3rd', '4th', 'OT'][n];
/** Where a game stands w seconds after the tip → { per, left: seconds of its clock, brk, fin, P: the share played, el: game seconds played }. */
function phase(w, ot) {
  const Q = [[0, 240, 1], [270, 510, 2], [570, 810, 3], [840, 1080, 4], ...(ot ? [[1110, 1210, 5]] : [])], end = ot ? 1210 : 1080, tot = ot ? 3180 : 2880, len = p => (p === 5 ? 300 : 720), done = p => (p >= 5 ? 2880 : (p - 1) * 720);
  if (w < 0) return { per: 0, left: 720, brk: 0, fin: 0, P: 0, el: 0, pre: 1 }; if (w >= end) return { per: ot ? 5 : 4, left: 0, brk: 0, fin: 1, P: 1, el: tot, over: w - end };
  for (const [a, b, p] of Q) { if (w >= a && w < b) { const el = Math.floor(((w - a) / (b - a)) * len(p)); return { per: p, left: len(p) - el, brk: 0, fin: 0, P: (done(p) + el) / tot, el: done(p) + el }; } if (w < a) { const q = p - 1; return { per: q, left: 0, brk: 1, fin: 0, P: done(p) / tot, el: done(p) }; } } return null;
}
/** The evening. o: { lag: theirs behind, ms (15e3); key: false for no Edge; names; twin: true (two men of one name on a side in theirs, and a stranger) } → N with N.look() and N.play(fromW, toW, events). */
async function evening(o = {}) {
  let N = null; const st = g => phase((((N && N.W.asOf) ?? Date.now()) - TIP) / 1000, !!g.ot), tweak = ({ g, p }) => (g.day !== T ? null : { m: Math.max(0, Math.round(p.m * st(g).P)) });
  N = await night({ T, sports: { nba: { games: 2, sides: 12, per: 4, days: 8, tweak } } }, { t0: TIP - 120e3, key: o.key, settings: o.settings, names: ['hmTile', 'hmHas', 'hmB', 'sbyBox', 'sbyList', 'sbyDown', 'hmStop', 'hmGo', ...(o.names || [])] });
  const { S, W } = N, G = W.sp.nba.G.filter(g => g.day === T); G[1].ot = true; N.G = G; N.bd.lag = o.lag ?? 15e3; N.TIP = TIP;
  W.clk = g => { const s = st(g); return [s.brk ? (s.per === 2 ? 'Half' : `End ${ord(s.per)}`) : ord(s.per), s.per, s.brk ? 0 : Math.floor(s.left / 60), s.brk ? 0 : s.left % 60]; };
  for (const g of G) N.bd.g.set(g.id, (x, at) => { const s = phase((at - TIP) / 1000, !!x.ot); if (s.pre) return { st: 'scheduled' }; if (s.fin && s.over >= 30) return { st: 'final', period: s.per, tw: o.tw }; const fin = s.fin; return { st: 'in_progress', period: s.per, time: fin ? `Q${s.per} :00.0` : s.brk ? (s.per === 2 ? 'Half' : `End Q${s.per}`) : `Q${s.per} ${Math.floor(s.left / 60)}:${String(s.left % 60).padStart(2, '0')}`, tw: o.tw }; });
  /** Real's own state of each game at this moment (what its list and box answer). */
  const sync = () => { for (const g of G) { const s = st(g); g.st = s.pre ? 'scheduled' : s.fin && s.over >= 20 ? 'final' : 'inprogress'; delete g.sc; } };
  const num = (sv, l) => { const x = (sv || []).find(y => y[0] === l); return x ? +String(x[1]).split('/')[0] : null; };
  /** What was true `back` ms ago: each game's score, period, clock and every player's points, rebounds, assists. */
  N.truth = (back = 0) => { W.asOf = Date.now() - back; try { return G.map(g => { const s = st(g), R = W.rows('nba', { ...g, st: 'inprogress' }), v = (r, l) => +((r.statValues.find(q => q.label === l) || {}).value || 0), sc = [g.a, g.h].map(t => R.filter(r => r.teamId === t.id).reduce((n, r) => n + v(r, 'pts'), 0)); return { id: g.id, s, sc, pl: new Map(R.map(r => [String(r.playerId), [v(r, 'pts'), v(r, 'reb'), v(r, 'ast')]])) }; }); } finally { W.asOf = null; } };
  /** What the main screen has of them now: the tile's row and the players' lines. */
  N.look = () => G.map(g => { const x = S.hmGames('nba').find(y => y.id === String(g.id)); if (!x) return { id: g.id, none: 1 }; S.HM.dr.set(x.id, 1); const X = x.st > 0 ? S.hmLiveBox(x) : null; return { id: g.id, st: x.st, per: x.per, pn: x.pn, left: x.mi != null && x.se != null ? x.mi * 60 + x.se : null, sc: [x.a.sc, x.h.sc], bd: !!x.bd, bx: X ? (X.bd ? 'bd' : 'real') : '', fin: !!(X && X.f), pl: new Map(X ? [...X.m].map(([pid, y]) => [String(pid), [num(y.sv, 'pts'), num(y.sv, 'reb'), num(y.sv, 'ast')]]) : []) }; });
  /** From `a` to `b` seconds after the tip, a look every `step` s; ev: { [second]: N => … } → the looks: { w, stop, calls, shown, truth }. */
  N.play = async (a, b, ev = {}, step = 5) => { const out = []; if (!N.opened) { require('./_feed').tab.now = TIP + a * 1000 - 60e3; sync(); await N.open(); N.opened = true; } for (let w = a; w <= b; w += step) { const dt = TIP + w * 1000 - Date.now(); if (dt > 0) await S.go(dt); sync(); if (ev[w]) ev[w](N); try { S.sbyTick(); } catch (e) { N.err = e; } S.hmPump(); await S.go(0); N.look(); S.hmPump(); await S.go(0); out.push({ w, stop: S.HM.stop, calls: N.calls.length, asked: N.F.asked.length, shown: N.look(), truth: N.truth() }); } return out; };
  return N;
}
/** What a run shows, counted: blanks (a score or a line that was there and is gone), steps back (a score, a player's count, the period or the clock going the wrong way), numbers over the truth, and how far behind the truth the shown points are. */
function judge(R) {
  const J = { blank: 0, back: 0, over: 0, clockUp: 0, behind: [], n: 0, fin: 0 }, last = new Map();
  for (const x of R) for (let i = 0; i < x.shown.length; i++) { const s = x.shown[i], t = x.truth[i], p = last.get(i); if (s.none) { if (p) J.blank++; continue; } J.n++;
    if (p) { if (p.sc[0] != null && (s.sc[0] == null || s.sc[1] == null)) J.blank++; for (const k of [0, 1]) if (s.sc[k] != null && p.sc[k] != null && s.sc[k] < p.sc[k]) J.back++; for (const [pid, v] of p.pl) { const y = s.pl.get(pid); if (!y) { if (s.st === 1) J.blank++; continue; } for (let j = 0; j < 3; j++) if (y[j] != null && v[j] != null && y[j] < v[j]) J.back++; }
      if (s.st === 1 && p.st === 1 && p.pn && s.pn && (s.pn < p.pn || (s.pn === p.pn && s.left != null && p.left != null && s.left > p.left + 1))) J.clockUp++; }
    for (const k of [0, 1]) if (s.sc[k] != null && s.sc[k] > t.sc[k] + 1) J.over++; /* (+1: Real's own made-up list adds a point to a level score) */ for (const [pid, y] of s.pl) { const v = t.pl.get(pid); if (v) for (let j = 0; j < 3; j++) if (y[j] != null && y[j] > v[j]) J.over++; }
    if (s.st === 1 && !t.s.pre) { let d = 0; for (const [pid, v] of t.pl) { const y = s.pl.get(pid); d += v[0] - (y && y[0] != null ? y[0] : 0); } J.behind.push(d); } if (s.fin) J.fin++; last.set(i, s); }
  J.avg = J.behind.length ? +(J.behind.reduce((a, b) => a + b, 0) / J.behind.length).toFixed(2) : null; J.worst = J.behind.length ? Math.max(...J.behind) : null; delete J.behind; return J;
}
module.exports = { evening, judge, phase, TIP };
