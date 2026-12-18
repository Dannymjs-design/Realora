// 1.29 — a synthetic game clock with stoppages, and the streams that see it, to score the panel's clock estimators against the truth.
// Used by tests/v129_clock_unit.js (a deterministic seed — it guards the fusion) and by the experiment in the notes.
//   true clock: running for U(play) s, stopped for U(stop) s, one period of `len` s;
//   Real: 'dense' (its store, a sighting each time its shown second changes, 3 s behind the truth), 'sparse' (its store, sent every
//         10–30 s, 3 s behind), 'reads' (no store: a read of /light every 15 s, 3 s behind);
//   the NHL's own feed (a snapshot every 20 s, exact at its instant — known from its Age — up to 4 s stale in bursts, with its running
//         flag; received a second after); ESPN (its value moves every 8–12 s, 9 s behind the truth; asked every 6 s, a sighting when it
//         changed).
//   (1.29.2) a made-up stand-in for Kalshi's live game data, only with o.kalshi (its own random sequence — the other streams stay as
//         they were for every seed). Every parameter here is invented — none describes Kalshi's real feed: messages every few seconds
//         while the clock runs and one or two at a stoppage, each with the clock in whole seconds and stamped with that second; now and
//         then a value a second back; a timeout flagged at some stoppages; each message available after a short made-up delay, polled
//         every 2 s (the panel's own cadence) — a sighting when the clock changed (dated by the stamp), or a stop when a newer timeout was
//         flagged.
const SPORTS = {
  nhl: { len: 1200, play: [20, 60], stop: [15, 45], period: 2, periodName: '2nd' },
  nba: { len: 720, play: [10, 60], stop: [5, 60], period: 2, periodName: '2nd' },
  nfl: { len: 900, play: [25, 45], stop: [20, 90], period: 2, periodName: '2nd' },
};
const rng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const U = (r, [a, b]) => a + (b - a) * r();

/** The true clock: segments [{ t0, t1, run }] from t = 0, and C(t) = seconds left (never below 0). */
function truth(sport, seed) {
  const sp = SPORTS[sport], r = rng(seed), seg = []; let t = 0, left = sp.len, run = r() < 0.5;
  while (left > 0 && t < sp.len * 4) { const d = U(r, run ? sp.play : sp.stop), use = run ? Math.min(d, left) : d; seg.push({ t0: t, t1: t + use, run, left0: left }); t += use; if (run) left -= use; run = !run; }
  const C = x => { if (x <= 0) return sp.len; for (const s of seg) if (x < s.t1) return s.run ? Math.max(0, s.left0 - (x - s.t0)) : s.left0; return 0; };
  const R = x => { for (const s of seg) if (x < s.t1) return s.run; return false; };
  return { seg, C, R, end: Math.min(t, sp.len * 4) };
}
/** The sightings each stream makes, in the order they become known: { t (known at, s), kind: 'real' | 'nhl' | 'espn', ... }. */
function streams(sport, seed, real, T) {
  const r = rng(seed * 7 + 3), out = [], lagR = 3;
  if (real === 'dense') { let last = null; for (let t = lagR; t < T.end; t += 0.25) { const v = Math.round(T.C(t - lagR)); if (v !== last) { out.push({ t, kind: 'real', src: 'store', left: v }); last = v; } } }
  else if (real === 'sparse') { let last = null; for (let t = lagR + U(r, [0, 5]); t < T.end; t += U(r, [10, 30])) { const v = Math.round(T.C(t - lagR)); if (v !== last) { out.push({ t, kind: 'real', src: 'store', left: v }); last = v; } } }
  else for (let t = lagR + U(r, [0, 5]); t < T.end; t += 15) out.push({ t, kind: 'real', src: 'read', left: Math.round(T.C(t - lagR)) });
  if (sport === 'nhl') for (let t = U(r, [0, 20]); t < T.end; t += 20) { const stale = r() < 0.3 ? U(r, [0, 4]) : 0; out.push({ t: t + 1, kind: 'nhl', at: t, left: Math.round(T.C(t - stale)), run: T.R(t - stale) }); }
  { let v = null, nextUp = U(r, [0, 10]), last = null; for (let t = 0; t < T.end; t += 6) { while (nextUp <= t) { v = Math.round(T.C(nextUp - 9)); nextUp += U(r, [8, 12]); } if (v != null && v !== last) { out.push({ t, kind: 'espn', left: v }); last = v; } } }
  return out.sort((a, b) => a.t - b.t);
}
/** (1.29.2) A made-up Kalshi-shaped stream's sightings for one game (invented parameters): { t (known at), kind: 'kalshi', at (dated by
 *  the stamp), left, stop? }. */
function kalshiStream(seed, T) {
  const r = rng(seed * 13 + 5), msgs = [], out = [];
  for (const s of T.seg) { // the made-up messages: through a run every few seconds; in a stoppage one or two, now and then a timeout flagged
    if (s.run) { for (let t = s.t0 + U(r, [0.3, 2]); t < s.t1; t += U(r, [2, 6])) msgs.push({ m: t, left: Math.max(0, Math.round(T.C(t))) }); }
    else { const to = r() < 1 / 4, n = 1 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const t = s.t0 + U(r, [0.5, Math.max(0.6, Math.min(8, s.t1 - s.t0))]); if (t < s.t1) msgs.push({ m: t, left: Math.max(0, Math.round(T.C(t))), to: to && i === 0 }); } }
  }
  msgs.sort((a, b) => a.m - b.m);
  for (const x of msgs) if (r() < 0.04 && !x.to) x.left += 1; // (now and then a value a second back)
  let i = 0, last = null, lastEv = -1, cur = null; const DELAY = 1.5; // (a made-up delay before a message can be polled)
  for (let p = U(r, [0, 2]); p < T.end; p += 2) {
    while (i < msgs.length && msgs[i].m + DELAY <= p) { cur = msgs[i]; if (cur.to) lastEv = cur.m; i++; }
    if (!cur) continue;
    const ts = Math.floor(cur.m), recv = p + 0.1;
    if (cur.left !== last) { out.push({ t: recv, kind: 'kalshi', at: Math.min(recv, ts + 0.5), left: cur.left }); last = cur.left; }
    if (cur.to && lastEv === cur.m && !cur.seen) { cur.seen = true; out.push({ t: recv, kind: 'kalshi', at: Math.min(recv, ts + 0.5), left: cur.left, stop: true }); }
  }
  return out;
}
/** Scores the 1.24.2 estimator (Real's own stream alone) and the fused clockNow over one game: mean |error| against the truth, every
 *  second from 2 minutes in. S: a script loaded with ['clockNow', 'clockEst', 'noteObs', 'extSee', 'cur', 'clockObs']. */
function score(S, sport, real, seed, o = {}) {
  const sp = SPORTS[sport], T = truth(sport, seed), ev = o.kalshi ? [...streams(sport, seed, real, T), ...kalshiStream(seed, T)].sort((a, b) => a.t - b.t) : streams(sport, seed, real, T), base = 1.75e12;
  if (S.settings) S.settings.kalshiClock = !!o.kalshi; // (1.29.2: Kalshi's sightings count only while ⚙'s setting is on)
  Object.assign(S.cur, { key: `${sport}:9${seed}`, sport, watch: { id: +`9${seed}`, sport }, game: null });
  const st = { nhl: { flip: false, hist: [], used: 0, ignored: 0, brk: 0 }, espn: { flip: false, hist: [], used: 0, ignored: 0, brk: 0 }, kalshi: { flip: false, hist: [], used: 0, ignored: 0, brk: 0 } };
  const gm = left => ({ id: +`9${seed}`, sport, status: 'inprogress', period: sp.period, periodName: sp.periodName, timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: Math.round(left % 60), awayTeamScore: 0, homeTeamScore: 0 });
  let i = 0; const err = { old: [], fused: [] }, from = {};
  for (let t = 1; t < T.end; t += 1) {
    while (i < ev.length && ev[i].t <= t) {
      const e = ev[i++], at = base + e.t * 1000;
      if (e.kind === 'real') { S.cur.game = gm(e.left); S.cur.gameAt = at; S.noteObs(S.cur.game, at, e.src); }
      else if (S.cur.game && !o.only && !(o.noEspn && e.kind === 'espn')) S.extSee(e.kind, { state: 'in', period: sp.period, left: e.left, run: e.run, brk: false, a: 0, h: 0, ...(e.stop ? { stop: true } : null) }, e.kind === 'nhl' || e.kind === 'kalshi' ? base + e.at * 1000 : at, st[e.kind]);
    }
    if (t < 120 || !S.cur.game || T.C(t) <= 0) continue;
    const now = base + t * 1000, truthV = T.C(t);
    const own = S.clockObs.filter(x => x.key === S.cur.key && x.period === sp.period), e0 = S.clockEst(own, now, sport), c = S.clockNow(now);
    if (!e0 || !c) continue;
    err.old.push(Math.abs(e0.left - truthV)); err.fused.push(Math.abs(c.left - truthV)); from[c.from] = (from[c.from] || 0) + 1;
  }
  const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  return { old: mean(err.old), fused: mean(err.fused), n: err.old.length, from };
}
/* 1.69.0 (L2) — a stop-heavy spell, and the clock as the panel SHOWS it (the user, Dec 17 2026: basketball's clock "just goes up and
 * down … this happens with live projections too"). Every parameter is invented; no outside feed's figure is in it. A game's last
 * L0 seconds (or a stretch of normal play): the clock runs for U(run) s, stops for U(stop) s; plays come while it runs (one every 1 / rate
 * s on average) and at each stop (a whistle, with a notice — "Personal foul on H. Wallace", "Timeout", the NHL's and the NFL's own words —
 * now and then, and free throws through the stop: the score up one at the same clock). Real's streams: 'sparse' (its store at plays only,
 * each 1–4 s late), 'dense' (its store every second the clock runs as well, 3 s late), 'reads' (no store: a read every 9 s, 3 s late);
 * '+espn' adds an ESPN-shaped stream (its value moves every 8–12 s, 9 s behind; asked every 3.6 s). lateRun drives the script's own entry
 * points (storeGame, noteObs + stopSee, extSee) and reads clockNow → glideTo every 0.1 s: how often and how far the shown clock went UP
 * (Real's own clock never goes up in it), its error against the truth, and the live projection (score + r × the clock shown, as tickAt)
 * — its downward moves between Real's sightings (dip) and its rises that are not a score (jump). */
const LATE_KINDS = {
  late: { L0: 150, run: [2, 10], stop: [20, 90], rate: 1 / 5, note: 0.6, ft: 0.55 },
  norm: { L0: 720, run: [10, 60], stop: [5, 60], rate: 1 / 8, note: 0.5, ft: 0.3 },
  nhlnorm: { L0: 1200, run: [20, 60], stop: [15, 45], rate: 1 / 10, note: 0.4, ft: 0 },
  nhllate: { L0: 150, run: [8, 40], stop: [15, 45], rate: 1 / 8, note: 0.4, ft: 0 },
  nflnorm: { L0: 900, run: [25, 45], stop: [20, 90], rate: 1 / 30, note: 0.3, ft: 0 },
  nfllate: { L0: 150, run: [4, 12], stop: [25, 60], rate: 1 / 30, note: 0.4, ft: 0 },
  // (the review of 1.69.0 (L2)) a clock running through several plays: football's running game (a play every ~40 s, the clock running
  // between them), hockey's long shifts, a basketball half's long stretches with Real's store at its plays
  // (`gap`: Real's plays while the clock runs come every gap[0]–gap[1] s, not at random)
  nflrun: { L0: 900, run: [120, 300], stop: [20, 60], rate: 1 / 40, gap: [32, 45], note: 0.3, ft: 0 },
  nhlrun: { L0: 1200, run: [60, 180], stop: [15, 40], rate: 1 / 25, gap: [10, 40], note: 0.4, ft: 0 },
  run: { L0: 720, run: [30, 90], stop: [5, 30], rate: 1 / 12, gap: [4, 20], note: 0.5, ft: 0.2 },
};
function lateGame(kind, sport, seed) {
  const K = LATE_KINDS[sport === 'nhl' || sport === 'nfl' ? sport + kind : kind], r = rng(seed), seg = []; let t = 0, left = K.L0, run = true;
  while (left > 0) { const d = U(r, run ? K.run : K.stop), use = run ? Math.min(d, left) : d; seg.push({ t0: t, t1: t + use, run, left0: left }); t += use; if (run) left -= use; run = !run; }
  const C = x => { if (x <= 0) return K.L0; for (const s of seg) if (x < s.t1) return s.run ? Math.max(0, s.left0 - (x - s.t0)) : s.left0; return 0; };
  const plays = []; let a = 0, h = 0;
  for (const s of seg) {
    if (s.run) { for (let x = s.t0 + U(r, [0.5, 3]); x < s.t1 - 0.3; x += K.gap ? U(r, K.gap) : -Math.log(1 - r()) / K.rate) { if (r() < 0.25 && kind === 'norm') { if (r() < 0.5) a += 2; else h += 2; } plays.push({ t: x, a, h, note: '' }); } }
    else {
      if (r() < 0.3) { if (r() < 0.5) a += 2; else h += 2; }
      const nt = r() < K.note ? (r() < 0.6 ? (sport === 'nhl' ? 'Stoppage (icing)' : sport === 'nfl' ? 'Incomplete pass' : 'Personal foul on H. Wallace') : 'Timeout') : '';
      plays.push({ t: s.t0, a, h, note: nt, stop: 1 });
      if (r() < K.ft) { const sideA = r() < 0.5; for (const off of [U(r, [8, 15]), U(r, [20, 30])]) { if (off >= s.t1 - s.t0 - 2) break; if (r() < 0.75) { if (sideA) a++; else h++; plays.push({ t: s.t0 + off, a, h, note: nt, ft: 1 }); } } }
    }
  }
  for (const p of plays) p.v = C(p.t);
  return { seg, C, end: t + 5, plays, K };
}
function latePushes(G, mode0, seed) {
  const espn = /\+espn/.test(mode0), mode = mode0.replace('+espn', ''), r = rng(seed * 7 + 3), out = [];
  const scoreAt = x => { let last = null; for (const p of G.plays) if (p.t <= x) last = p; return last; };
  if (espn) { const re = rng(seed * 11 + 1); let v = null, sc = null, nextUp = U(re, [0, 10]), last = null; for (let t = 0; t < G.end; t += 3.6) { while (nextUp <= t) { v = G.C(nextUp - 9); sc = scoreAt(nextUp - 9); nextUp += U(re, [8, 12]); } if (v != null && v !== last) { out.push({ t: t + 0.3, v: Math.round(v), a: sc ? sc.a : 0, h: sc ? sc.h : 0, src: 'espn' }); last = v; } } }
  if (mode === 'reads') { for (let t = 3 + U(r, [0, 5]); t < G.end; t += 9 + U(r, [0, 0.6])) { const p = scoreAt(t - 3); out.push({ t, v: G.C(t - 3), a: p ? p.a : 0, h: p ? p.h : 0, note: p ? p.note : '', src: 'read' }); } }
  // (the review of 1.69.0 (L2)) reads with spells of only the live check's: the clock read every 9 s is skipped while an in-game update
  // is made (cur.phase 'busy') and rests after a failed read — a spell of 72–144 s every 2–4 minutes in which only every 4th read lands
  else if (mode === 'reads36') { let busyTo = -1, nextBusy = U(r, [30, 120]), k = 0; for (let t = 3 + U(r, [0, 5]); t < G.end; t += 9 + U(r, [0, 0.6]), k++) { if (t >= nextBusy && busyTo < t) { busyTo = t + U(r, [72, 144]); nextBusy = busyTo + U(r, [120, 240]); k = 0; } if (t < busyTo && k % 4) continue; const p = scoreAt(t - 3); out.push({ t, v: G.C(t - 3), a: p ? p.a : 0, h: p ? p.h : 0, note: p ? p.note : '', src: 'read' }); } }
  else {
    for (const p of G.plays) out.push({ t: p.t + (mode === 'dense' ? 3 : U(r, [1, 4])), v: p.v, a: p.a, h: p.h, note: p.note, src: 'store' });
    if (mode === 'dense') for (const s of G.seg) if (s.run) for (let x = s.t0 + 1; x < s.t1; x += 1) { const p = scoreAt(x); out.push({ t: x + 3, v: G.C(x), a: p ? p.a : 0, h: p ? p.h : 0, note: '', src: 'store' }); }
  }
  return out.sort((x, y) => x.t - y.t);
}
/** The names lateRun needs from the loaded script. */
const LATE_NAMES = ['extSee', 'clockNow', 'clockEst', 'noteObs', 'glideTo', 'storeGame', 'stopSee', 'cur', 'clockObs', 'settings', 'view'];
function lateRun(S, sport, kind, mode, seed, r = 0.05) {
  const G = lateGame(kind, sport, seed), ev = latePushes(G, mode, seed), base = 1.75e12 + seed * 1e7;
  const per = kind === 'norm' || kind === 'run' ? (sport === 'ncaam' ? 1 : 2) : sport === 'ncaam' ? 2 : sport === 'nhl' ? 3 : 4;
  const gm = (v, a, h, note) => { const o = { period: per, periodName: String(per), timeRemainingMinutes: Math.floor(v / 60), timeRemainingSeconds: Math.floor(v % 60), status: 'inprogress', awayTeamScore: a, homeTeamScore: h, liveNote: note }; if (v < 60) o.clockDecimal = (Math.floor(v * 10) / 10).toFixed(1); return o; };
  const id = 800 + seed; Object.assign(S.cur, { key: `${sport}:${id}`, sport, watch: { id, sport }, gameId: id, data: { names: { a: ['AWY', 'Away'], h: ['HOM', 'Home'] } } });
  S.cur.game = { id, sport, ...gm(G.K.L0, 0, 0, ''), awayTeam: { key: 'AWY', name: 'Away' }, homeTeam: { key: 'HOM', name: 'Home' } }; delete S.cur.game.liveNote; S.cur.gameAt = base;
  S.view.open = true;
  if (mode.startsWith('reads')) { S.noteObs(S.cur.game, base, 'read'); S.stopSee(null, S.cur.game, base, 'read', S.cur.game); } else S.storeGame(gm(G.K.L0, 0, 0, ''), base); // (the store's first look: never a sighting)
  // (the review of 1.69.0 (L2)) and the other way: the clock shown falling faster than a clock does in one frame (a catch-up after it
  // waited — `drop` the largest, `fall` all of it; a fall past 1 s in a frame counted in `snap`) and how long it stood still while the
  // true clock ran (`frz`, s)
  // — and the rises inside the rule book's late window (`riseL`, `riseNL`: the NBA's and the WNBA's last 2:00, college's last minute)
  const est = { flip: false, hist: [], used: 0, ignored: 0, brk: 0 }, m = { rise: 0, riseN: 0, riseMax: 0, big: 0, err: 0, n: 0, dip: 0, jump: 0, drop: 0, fall: 0, snap: 0, frz: 0, riseL: 0, riseNL: 0 };
  const lw = kind === 'late' ? ({ nba: 120, wnba: 120, ncaam: 60, ncaaw: 60 })[sport] || 0 : 0;
  let i = 0, prev = null, prevP = null, prevSc = 0, rising = false, riseNow = 0, tPrev = null;
  for (let t = 0.1; t < G.end; t += 0.1) {
    let got = false;
    while (i < ev.length && ev[i].t <= t) {
      const e = ev[i++], at = base + e.t * 1000;
      if (e.src === 'store') { S.storeGame(gm(e.v, e.a, e.h, e.note), at); got = true; }
      else if (e.src === 'espn') S.extSee('espn', { state: 'in', period: per, left: e.v, brk: false, a: e.a, h: e.h }, at, est);
      else { const was = S.cur.game, g = { ...was, ...gm(e.v, e.a, e.h, e.note) }, own = { ...g }; delete g.liveNote; S.cur.game = g; S.cur.gameAt = at; S.noteObs(g, at, 'read'); S.stopSee(was, g, at, 'read', own); got = true; }
    }
    const now = base + t * 1000, c = S.clockNow(now); if (!c) continue;
    const shown = S.glideTo(c, now), tv = G.C(t); if (tv <= 0) break;
    const sc = (+S.cur.game.awayTeamScore || 0) + (+S.cur.game.homeTeamScore || 0), proj = sc + r * shown;
    if (prev != null) {
      if (shown > prev + 0.02 && tv <= lw) { m.riseL += shown - prev; if (!rising) m.riseNL++; }
      if (shown > prev + 0.02) { m.rise += shown - prev; if (!rising) { m.riseN++; riseNow = 0; } riseNow += shown - prev; rising = true; m.riseMax = Math.max(m.riseMax, riseNow); if (riseNow >= 1 && riseNow - (shown - prev) < 1) m.big++; } else rising = false;
      const fl = prev - shown - 0.1; if (fl > 1e-6) { m.drop = Math.max(m.drop, fl); m.fall += fl; if (fl > 1) m.snap++; }
      if (Math.abs(shown - prev) < 1e-9 && tPrev != null && tv < tPrev - 1e-9) m.frz += 0.1;
      const dp = proj - prevP - (sc - prevSc);
      if (dp > 1e-6) m.jump += dp; else if (dp < -1e-6 && !got) m.dip += -dp;
    }
    m.err += Math.abs(shown - tv); m.n++; prev = shown; prevP = proj; prevSc = sc; tPrev = tv;
  }
  m.err /= Math.max(1, m.n);
  return m;
}
/** lateRun over seeds 1…n, summed (rises, dips, jumps) and averaged (the error). */
function lateSuite(S, sport, kind, mode, n = 6) {
  const g = { riseN: 0, big: 0, rise: 0, riseMax: 0, err: 0, dip: 0, jump: 0, drop: 0, fall: 0, snap: 0, frz: 0, riseL: 0, riseNL: 0 };
  for (let seed = 1; seed <= n; seed++) { const m = lateRun(S, sport, kind, mode, seed); g.riseN += m.riseN; g.big += m.big; g.rise += m.rise; g.riseMax = Math.max(g.riseMax, m.riseMax); g.err += m.err / n; g.dip += m.dip; g.jump += m.jump; g.drop = Math.max(g.drop, m.drop); g.fall += m.fall; g.snap += m.snap; g.frz += m.frz; g.riseL += m.riseL; g.riseNL += m.riseNL; }
  for (const k of Object.keys(g)) g[k] = +g[k].toFixed(2);
  return g;
}
module.exports = { SPORTS, truth, streams, kalshiStream, score, rng, LATE_KINDS, lateGame, latePushes, lateRun, lateSuite, LATE_NAMES };
