  /* A STAND-IN for the race's engine (tools/preview/race.js puts it in the engine's place for the previews and the page's own test; never shipped): made-up games in the contract's shapes (RACE.md), by a fixed seed. lapFxSet(name) picks one; else by the sport and the stat of the page. */
  let lapFx = null; const lapFxM = new Map(); function lapFxSet(v) { lapFx = v || null; lapFxM.clear(); }
  const lapFxR = s => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  const LAP_FX = {
    live: { tf: 1.3, kind: 'clock', per: 4, len: 720, mean: 25, inc: [1, 2, 2, 2, 3], n: 18, at: 0.625, unit: ['point', 'points'], line: 24.5, proj: 27.4, bench: 1 },
    flag: { kind: 'clock', per: 4, len: 720, mean: 6, inc: [1], n: 18, at: 0.625, unit: ['assist', 'assists'], line: 6.5, proj: 7.8, bench: 1, cold: 1 },
    done: { kind: 'clock', per: 4, len: 720, mean: 8, inc: [1], n: 16, at: 1, unit: ['rebound', 'rebounds'], line: 7.5, proj: null, bench: 1 },
    team: { tf: 1.2, kind: 'clock', per: 4, len: 720, mean: 113, inc: [1, 2, 2, 2, 3, 3], n: 20, at: 0.55, unit: ['point', 'points'], line: 112.5, proj: 115.2, team: 1 },
    nhl: { kind: 'clock', per: 3, len: 1200, mean: 3.4, inc: [1], n: 17, at: 0.45, unit: ['shot', 'shots'], line: 2.5, proj: 3.6, pre: 'P' },
    nfl: { kind: 'clock', per: 4, len: 900, mean: 68, inc: [4, 7, 9, 12, 18, 26], n: 12, at: 0.7, unit: ['yard', 'yards'], line: 62.5, proj: 70.5 },
    soc: { kind: 'clock', per: 2, len: 2700, mean: 2.8, inc: [1], n: 14, at: 0.6, unit: ['shot', 'shots'], line: 2.5, proj: 3.1, pre: 'H' },
    mlb: { kind: 'step', hi: 9, mean: 4.6, inc: [1, 1, 1, 2], n: 15, at: 6 / 9, unit: ['run', 'runs'], line: 4.5, proj: 5.2, team: 1, word: 'inning' },
    golf: { kind: 'step', hi: 18, mean: -2, inc: [-1, -1, 1], n: 12, at: 11 / 18, unit: ['to par', 'to par'], line: -1.5, proj: -2.6, up: -1, word: 'hole' },
    ten: { kind: 'step', hi: 3, mean: 21, inc: [1], n: 11, at: 1 / 3, unit: ['game', 'games'], line: 21.5, proj: 22.4, word: 'set' },
    pre: { kind: 'clock', per: 4, len: 600, mean: 17, inc: [1, 2, 2, 3], n: 14, at: null, unit: ['point', 'points'], line: 16.5, proj: 17.8, bench: 1 },
    few: { kind: 'clock', per: 2, len: 1200, mean: 14, inc: [1, 2, 2, 3], n: 3, at: 0.4, unit: ['point', 'points'], line: 13.5, proj: 14.1, pre: 'H' },
  };
  function lapFxScn(sel, q) { if (lapFx) return lapFx; const T = sel.k === 't', s = q.stat; return { nba: T ? 'team' : s === 'min' || s === 'pm' ? 'no' : s === 'ast' ? 'flag' : s === 'reb' ? 'done' : 'live', wnba: 'pre', ncaam: 'few', ncaaw: 'few', nhl: 'nhl', nfl: 'nfl', soccer: T ? 'busy' : 'soc', mlb: 'mlb', golf: 'golf', tennis: 'ten', ufc: 'bad' }[sel.sp] || 'live'; }
  /** One made-up game: what was added, when (P from [0, 0]), on the bench (off), his fouls (pf). */
  function lapFxGame(F, R, hi, frac = 1, tf = 0) {
    const step = F.kind === 'step', tot = F.up === -1 ? 0 : Math.max(0, F.mean * (tf || 0.55 + 0.9 * R())), off = F.bench ? [[hi * (0.19 + 0.04 * R()), hi * (0.33 + 0.05 * R())], [hi * (0.68 + 0.04 * R()), hi * (0.8 + 0.04 * R())]].map(a => a.map(Math.round)) : null, on = x => !off || !off.some(([a, b]) => x >= a && x < b), P = [[0, 0]], E = []; let v = 0;
    if (F.up === -1) { for (let h = 1; h <= hi; h++) { const r = R(); E.push([h, r < 0.2 ? -1 : r > 0.86 ? 1 : 0]); } }
    else if (step) { let left = Math.round(tot); if (F.word === 'set') { for (let h = 1; h <= hi; h++) if (h < 3 || R() < 0.45) E.push([h, 8 + Math.floor(R() * 5)]); } else { for (let h = 1; h <= hi && left > 0; h++) if (R() < 0.42) { const a = Math.min(left, F.inc[Math.floor(R() * F.inc.length)]); E.push([h, a]); left -= a; } } }
    else { let s = 0; while (s < tot) { const a = F.inc[Math.floor(R() * F.inc.length)]; let x = Math.round(R() * hi / 5) * 5, k = 0; while (!on(x) && k++ < 40) x = Math.round(R() * hi / 5) * 5; E.push([x, a]); s += a; } E.sort((a, b) => a[0] - b[0]); }
    const end = hi * frac; for (const [x, a] of E) { if (x > end + 1e-9) break; if (!a) continue; v += a; if (P[P.length - 1][0] === x) P[P.length - 1][1] = v; else P.push([x, v]); }
    const pf = F.bench ? [0.14, 0.41, 0.58, 0.9].filter(() => tf || R() < 0.6).map(f => Math.round(hi * f)).filter(x => x <= end) : null;
    return { P, v, off: off && off.filter(a => a[0] < end).map(([a, b]) => [a, Math.min(b, end)]), pf };
  }
  /** Minutes on the floor: the clock's x with the bench taken out. */
  const lapFxMin = (x, off) => (x - (off || []).reduce((s, [a, b]) => s + Math.max(0, Math.min(x, b) - a), 0)) / 60;
  function lapOf(sel, q) {
    const scn = lapFxScn(sel, q), lap = q.lap || {}, mins = lap.ax === 'm', side = q.side === 'u' ? 'u' : 'o', k = [scn, sel.id, q.stat, side, q.line, lap.ax, lap.st, lap.mg, lap.bb, q.venue, q.opp].join('|'); if (lapFxM.has(k)) return lapFxM.get(k);
    const put = L => { lapFxM.set(k, L); return L; }, st = { key: q.stat || 'pts', sgn: scn === 'golf' ? 1 : 0 };
    if (scn === 'busy') return { can: 1, no: '', sp: sel.sp, busy: 1, bad: 0, past: [], of: 0, miss: [], now: null, nx: null, line: q.line, side, proj: null, unit: ['shot', 'shots'], up: 1, st, ax: null };
    if (scn === 'bad') return { can: 1, no: '', sp: sel.sp, busy: 0, bad: 1, past: [], of: 0, miss: [], now: null, nx: null, line: q.line, side, proj: null, unit: ['point', 'points'], up: 1, st, ax: null };
    if (scn === 'no') return put({ can: 0, no: 'Real\'s plays don\'t time minutes or plus / minus.', sp: sel.sp, st, past: [], of: 0, miss: [], now: null, nx: null, line: q.line, side, proj: null, busy: 0, bad: 0 });
    const F = LAP_FX[scn]; if (mins && (!F.bench || F.kind !== 'clock')) return put({ can: 0, no: 'Minutes on the floor are counted for basketball players alone.', sp: sel.sp, st, past: [], of: 0, miss: [], now: null, nx: null, line: q.line, side, proj: null, busy: 0, bad: 0 });
    const R = lapFxR(1234567 + scn.length * 977 + scn.charCodeAt(0) * 31), step = F.kind === 'step', hi = step ? F.hi : F.per * F.len, ord = n => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`, pre = F.pre || 'Q';
    const cuts = step ? Array.from({ length: hi }, (_, i) => [i + 1, String(i + 1)]) : Array.from({ length: F.per }, (_, i) => [i * F.len, pre === 'H' ? `${ord(i + 1)} half` : `${pre}${i + 1}`]);
    const say = x => { if (step) return x <= 0 ? 'at the start' : `after ${F.word === 'set' ? `set ${Math.round(x)}` : `${Math.round(x)} ${F.word}${Math.round(x) === 1 ? '' : 's'}`}`; if (mins) return `${Math.round(x * 2) / 2} min on the floor`; if (x <= 0) return 'at the start'; if (x >= hi) return 'at the end'; if (F.per % 2 === 0 && x === hi / 2) return 'at half-time'; const p = Math.min(F.per - 1, Math.floor(x / F.len)), l = F.len - (x - p * F.len), t = `${Math.floor(l / 60)}:${String(Math.round(l % 60)).padStart(2, '0')}`; return pre === 'H' ? (sel.sp === 'soccer' ? `${Math.floor(x / 60)}'` : `${t} in the ${ord(p + 1)} half`) : `${t} in the ${ord(p + 1)}`; };
    const OPP = ['RIV', 'DUN', 'HBR', 'SEH', 'BAM', 'LST', 'UCN', 'KES', 'MOR', 'TAL'], all = Array.from({ length: F.n + 4 }, (_, i) => { const G = lapFxGame(F, R, hi), mg = R() < 0.3 ? 'b' : 'c', w = R() < 0.55, d = new Date(Date.UTC(2026, 11, 29 - 2 * i - (i > 6 ? 3 : 0))); return { ...G, ot: 0, fl: { st: i % 6 === 4 ? 'b' : 's', mg, bb: i % 5 === 2 ? '1' : '0' }, g: { gid: `fx${i}`, d: `${d.getUTCMonth() + 1}/${d.getUTCDate()}`, opp: OPP[i % OPP.length], at: i % 2 ? '@' : '', wl: w ? 'W' : 'L', sc: w ? '112-104' : '98-107', v: G.v, home: !(i % 2) } }; });
    const keep = all.filter(x => (!lap.st || x.fl.st === lap.st) && (!lap.mg || x.fl.mg === lap.mg) && (!lap.bb || x.fl.bb === lap.bb) && (q.venue === 'home' ? x.g.home : q.venue === 'away' ? !x.g.home : true)), inIt = keep.filter((_, i) => i % 9 !== 7), past = inIt.slice(0, Math.min(20, F.n)), conv = x => (mins ? { ...x, P: x.P.map(([a, b]) => [Math.round(lapFxMin(a, x.off) * 10) / 10, b]), pf: x.pf && x.pf.map(a => Math.round(lapFxMin(a, x.off) * 10) / 10), off: null } : x);
    const T = F.at == null ? null : lapFxGame(F, lapFxR(99 + scn.length), hi, F.at, F.cold ? 0.6 : F.tf || 1.06), nx = Math.round(hi * (F.at || 0)), cs = x => { const l = F.len - (x % F.len); return `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}`; }, clk = step ? '' : F.at >= 1 ? 'Final' : `${pre === 'H' ? 'H' : pre}${Math.floor(nx / F.len) + 1} ${cs(nx)}`;
    const now = T ? (({ P, v, off, pf }) => ({ gid: 'fxnow', opp: 'RIV', home: true, x: mins ? Math.round(lapFxMin(nx, T.off) * 10) / 10 : nx, v, clk, P, off, pf, over: F.at >= 1 ? 1 : 0 }))(conv(T)) : null;
    const mhi = mins ? 36 : hi, mcuts = mins ? [[12, '12'], [24, '24'], [36, '36']] : cuts;
    return put({ can: 1, no: '', sp: sel.sp, team: F.team ? 1 : 0, lens: q.lens || 'for', st, unit: F.unit, up: F.up || 1, ax: { kind: mins ? 'mins' : F.kind, hi: mhi, end: mins ? 40 : hi, cuts: mcuts, say }, past: past.map(conv), of: keep.length, miss: keep.length > inIt.length ? [[keep.length - inIt.length, 'whose plays don\'t come to the box']] : [], now, nx: T ? null : { gid: 'fxnext', opp: 'RIV', home: true, t: Date.now() + 3 * 3600e3 }, line: q.line != null ? +q.line : F.line, side, proj: F.proj == null ? null : { v: F.proj, by: 'est', ...(scn === 'team' ? { lean: '' } : {}) }, flt: lap.st || lap.mg || lap.bb || (q.venue && q.venue !== 'all') ? 1 : 0, busy: 0, bad: 0 });
  }
  function lapAt(P, x) { let v = 0; for (const [a, b] of P || []) { if (a > x + 1e-9) break; v = b; } return v; }
  const lapFxQ = (A, p) => { const S = [...A].sort((a, b) => a - b), i = (S.length - 1) * p, l = Math.floor(i), h = Math.ceil(i); return S.length ? S[l] + (S[h] - S[l]) * (i - l) : 0; };
  function lapStand(L, x, v) { let a = 0, b = 0, l = 0; for (const g of L.past) { const w = lapAt(g.P, x), d = (v - w) * L.up; if (d > 0) a++; else if (d < 0) b++; else l++; } return { a, b, l, n: L.past.length }; }
  function lapFrom(L, x, v) {
    const un = L.side === 'u', G = L.past.map((g, i) => { const add = g.v - lapAt(g.P, x), end = v + add; return { i, add, end, win: end === L.line ? null : (end > L.line) !== un }; }), A = G.map(g => g.add), whole = Number.isInteger(L.line);
    const need = L.line == null ? null : un ? Math.ceil(L.line - v) - 1 + (whole ? 0 : 0) : Math.floor(L.line - v) + 1, left = Math.max(0, L.ax.hi - x);
    return { n: G.length, k: G.filter(g => g.win === true).length, push: G.filter(g => g.win === null).length, need, left, pace: need > 0 && left > 0 ? left / need : null, add: { med: lapFxQ(A, 0.5), lo: lapFxQ(A, 0.25), hi: lapFxQ(A, 0.75) }, G };
  }
  function lapLike(L, x, v) {
    const un = L.side === 'u', max = Math.max(1, Math.round(Math.abs(v) * 0.25)), T = L.past.map((g, i) => ({ i, then: lapAt(g.P, x), end: g.v })); if (T.length < 8) return null;
    for (let tol = 0; tol <= max; tol++) { const G = T.filter(g => Math.abs(g.then - v) <= tol); if (G.length >= 5 || tol === max) { if (G.length < 3) return null; return { tol, n: G.length, k: G.filter(g => g.end !== L.line && (g.end > L.line) !== un).length, G: G.map(g => ({ ...g, win: g.end === L.line ? null : (g.end > L.line) !== un })) }; } } return null;
  }
  function lapLeft(L, x) {
    const C = L.ax.cuts, hi = L.ax.hi, S = L.ax.kind === 'step' ? C.map(([a, l]) => [a - 1, a, L.ax.hi > 9 ? `hole ${l}` : L.ax.hi === 3 ? `set ${l}` : `inning ${l}`]) : C.map(([a, l], i) => [a, i + 1 < C.length ? C[i + 1][0] : hi, L.ax.kind === 'mins' ? `to ${i + 1 < C.length ? C[i + 1][0] : hi} min` : l.replace(/^Q(\d)$/, (_, n) => `${n}${['st', 'nd', 'rd', 'th'][n - 1]} quarter`).replace(/^P(\d)$/, (_, n) => `${n}${['st', 'nd', 'rd'][n - 1]} period`)]);
    if (L.ax.kind === 'mins') S.unshift([0, C[0][0], `to ${C[0][0]} min`]);
    const out = []; let G = S.filter(s => s[1] > x + 1e-9); if (L.ax.hi > 9 && L.ax.kind === 'step') { const a = Math.max(x, 0); G = [[a, Math.min(9, hi), 'front nine'], [Math.max(a, 9), hi, 'back nine']].filter(s => s[1] > s[0]); }
    for (const [a, b, lab] of G) { const from = Math.max(a, x), A = L.past.map(g => lapAt(g.P, b) - lapAt(g.P, from)); out.push({ lab: from > a ? `rest of the ${lab.replace(/ quarter| period/, '')}` : lab, med: lapFxQ(A, 0.5), lo: lapFxQ(A, 0.25), hi: lapFxQ(A, 0.75), n: A.length, some: A.filter(Boolean).length }); } return out;
  }
  function lapUsual(L) { const hi = L.ax.hi, step = L.ax.kind === 'step', N = step ? hi : 48, P = [], lo = [], up = []; for (let i = 0; i <= N; i++) { const x = hi * i / N, A = L.past.map(g => lapAt(g.P, x)); P.push([x, lapFxQ(A, 0.5)]); lo.push([x, lapFxQ(A, 0.25)]); up.push([x, lapFxQ(A, 0.75)]); } return { P, lo, hi: up, n: L.past.length }; }
  function lapPath(L, line) { const U = lapUsual(L).P, at = x => { let v = 0; for (let i = 0; i < U.length; i++) { if (U[i][0] > x) { const a = U[i - 1], b = U[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } v = U[i][1]; } return v; }, x0 = L.now ? L.now.x : 0, v0 = L.now ? L.now.v : 0, u0 = at(x0), u1 = at(L.ax.hi), d = u1 - u0; if (line == null || x0 >= L.ax.hi) return []; return [[x0, v0], ...U.filter(p => p[0] > x0).map(([x, u]) => [x, v0 + (line - v0) * (Math.abs(d) > 1e-9 ? (u - u0) / d : (x - x0) / (L.ax.hi - x0))])]; }
  function lapFlag(L) { if (!L.proj || !L.now || L.now.over || L.line == null || L.past.length < 10 || L.flt) return null; const up = L.proj.v > L.line, k = L.past.filter(g => { const end = L.now.v + g.v - lapAt(g.P, L.now.x); return up ? end < L.line : end > L.line; }).length; return k >= 0.7 * L.past.length ? { k, n: L.past.length, proj: L.proj.v, line: L.line, w: '' } : null; }
  function lapQuote(L) { if (!L.now || L.past.length < 8) return null; const s = lapStand(L, L.now.x, L.now.v); return { k: s.a, n: s.n, w: `ahead of ${s.a} of ${s.n}` }; }
