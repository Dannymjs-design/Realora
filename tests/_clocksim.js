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
module.exports = { SPORTS, truth, streams, kalshiStream, score, rng };
