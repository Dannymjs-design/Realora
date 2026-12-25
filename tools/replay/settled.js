#!/usr/bin/env node
// settled (1.79.0) — 1.70.12 (s)'s Settled headline replayed offline over a game's raw head series: the ticker's slide between renders,
// Real's reads every c seconds (plus every score and period start), and the SCRIPT'S OWN rule (sldStep / sldSig / sldOt / sldRule, loaded
// from a script copy by tests/_script.js) decided once a second on the value drawn — the "displayed" number the owner sees. Ported from the
// scratch replay that made 1.70.12's published table (its seriesC / settleBuilt and anal.js's flips / runsOf, word for word).
// A series is run3.js --series's (games[].series.st) or the scratch replay's (games[].st): rows
//   [t (real ms), e (game s), period, secs, kind (1 score, 2 period start), sa, sh, Th, Tm, Tk, Ts, Mh, Mm, Mk, Ms, pU, reds].
// usage: node tools/replay/settled.js <result with series> --sport=<s> [--file=<script copy>] [--c=1,5,12] [--json=<out>]
//   → per number (total, margin): flips a game raw → Settled at each read cadence, reversals ≥ ½ deadband, changes, the run lag (median /
//   p95, and p95 in 5:00–2:00 left and the last 2:00 + overtime), the worst gap in the last 2:00 — the published table's columns.
'use strict';
const fs = require('fs'), path = require('path');
const SPEC = { nba: { reg: 2880, P: 4, ev: 'hoops' }, wnba: { reg: 2400, P: 4, ev: 'hoops' }, ncaam: { reg: 2400, P: 2, ev: 'hoops' }, ncaaw: { reg: 2400, P: 4, ev: 'hoops' }, nhl: { reg: 3600, P: 3, ev: 'goal' }, soccer: { reg: 5400, P: 2, ev: 'goal' }, nfl: { reg: 3600, P: 4, ev: 'score' }, ncaaf: { reg: 3600, P: 4, ev: 'score' } };
const r1 = v => Math.round(v * 10) / 10;
/** Flips and changes of a displayed series (rounded as the tile shows it: one decimal); thr > 0: a zigzag's reversals of at least thr. */
function flips(A, from = 0, to = A.length, thr = 0) {
  let last = NaN, dir = 0, fl = 0, ch = 0, sz = 0, anchor = NaN, ZH = -Infinity, ZL = Infinity;
  for (let i = from; i < to; i++) { const v = r1(A[i]); if (!Number.isFinite(v)) continue; if (!Number.isFinite(last)) { last = v; anchor = v; ZH = v; ZL = v; continue; }
    if (thr > 0) {
      if (!Number.isFinite(anchor) || dir === 0) { if (!(anchor >= -Infinity)) anchor = v; ZH = Math.max(ZH, v); ZL = Math.min(ZL, v); if (ZH - v >= thr) { dir = -1; anchor = v; } else if (v - ZL >= thr) { dir = 1; anchor = v; } continue; }
      if (dir > 0) { if (v > anchor) anchor = v; else if (anchor - v >= thr) { fl++; dir = -1; anchor = v; } }
      else { if (v < anchor) anchor = v; else if (v - anchor >= thr) { fl++; dir = 1; anchor = v; } }
      continue; }
    if (v !== last) { const d = Math.sign(v - last); ch++; sz += Math.abs(v - last); if (dir && d !== dir) fl++; dir = d; last = v; } }
  return { fl, ch, sz };
}
/** Genuine runs of the raw number: ≥ 2·db past its extreme of the last 180 s and not back within db over the next 120 s. */
function runsOf(R, db, n, look = 180, hold = 120) {
  const out = []; let i = look;
  while (i < n) {
    let mn = Infinity, mx = -Infinity; for (let j = i - look; j <= i; j++) { const v = R[j]; if (v < mn) mn = v; if (v > mx) mx = v; }
    const v = R[i]; let dir = 0, r0 = 0;
    if (v - mn >= 2 * db) { dir = 1; r0 = mn; } else if (mx - v >= 2 * db) { dir = -1; r0 = mx; }
    if (dir) { let ok = true; for (let j = i; j < Math.min(n, i + hold); j++) if ((R[j] - r0) * dir < db) { ok = false; break; } if (ok) { out.push({ i, r0, dir }); i += look; continue; } }
    i += 1;
  }
  return out;
}
/** The raw head with renders at reads every c s (plus every score state and period start); between renders the ticker slides it. */
function seriesC(s, c, sport) {
  if (!s || s.length < 5) return null;
  const reg = SPEC[sport].reg, t0 = s[0][0], n = Math.ceil((s[s.length - 1][0] - t0) / 1000) + 1;
  const T = new Float64Array(n), M = new Float64Array(n), per = new Int16Array(n), eL = new Float64Array(n), sa = new Int16Array(n), sh = new Int16Array(n), rd = new Int8Array(n);
  const ev = new Uint8Array(n); for (const x of s) if (x[4]) ev[Math.min(n - 1, Math.ceil((x[0] - t0) / 1000))] = 1;
  let k = 0, kr = 0;
  for (let i = 0; i < n; i++) {
    const tau = t0 + i * 1000;
    while (k + 1 < s.length && s[k + 1][0] <= tau) k++;
    if (i % c === 0 || ev[i] || s[k][2] !== s[kr][2]) kr = k;
    const a = s[kr], b = s[k], nx = s[k + 1];
    let eNow = b[1]; if (nx && nx[2] === b[2] && nx[0] > b[0]) eNow = b[1] + (nx[1] - b[1]) * (tau - b[0]) / (nx[0] - b[0]);
    const run = b[2] === a[2] ? Math.max(0, eNow - a[1]) : 0;
    const tp = (h, m, ticks, secs) => (ticks && secs > 0 ? h + m * Math.max(0, secs - run) / secs : h + (secs === 0 ? 0 : m));
    T[i] = Math.max(a[5] + a[6], tp(a[7], a[8], a[9], a[10])); M[i] = a[11] == null ? NaN : tp(a[11], a[12], a[13], a[14]);
    per[i] = b[2]; eL[i] = reg - eNow; sa[i] = b[5]; sh[i] = b[6]; rd[i] = b[16] || 0;
  }
  return { n, T, M, per, eL, sa, sh, rd };
}
/** The script's own rule over a series, decided every second on the value drawn. S: { sldStep, sldSig, sldOt }. */
function settleBuilt(S, x, k, sport) {
  const R = x[k], out = new Float64Array(x.n), m = { s: NaN, sd: 0, pt: 0, at: 0, sig: null };
  for (let i = 0; i < x.n; i++) {
    const g = { period: x.per[i], periodName: '', awayTeamScore: x.sa[i], homeTeamScore: x.sh[i], scorers: sport === 'soccer' ? { redCards: { away: Array(x.rd[i]).fill(0), home: [] } } : null };
    out[i] = Number.isFinite(R[i]) ? S.sldStep(m, R[i], 1e9 + i * 1000, { sp: sport, k, sig: S.sldSig(g, sport, 0), left: x.eL[i], ot: S.sldOt(g, sport), hid: false }) : out[i - 1] || NaN;
  }
  return out;
}
const q = (a, z) => { if (!a.length) return NaN; const b = [...a].sort((u, v) => u - v); return b[Math.min(b.length - 1, Math.floor(z * b.length))]; };
const mean = a => (a.length ? a.reduce((u, v) => u + v, 0) / a.length : NaN);
const loadRule = file => require('../../tests/_script.js').load(['sldStep', 'sldSig', 'sldOt', 'sldRule', 'cur'], {}, { file });
const seriesOfGame = g => (g.series && g.series.st) || g.st || null;
/** One game, one number (T / M), one cadence → { raw, set (Float64Arrays), fr, fs, frh, fsh, lag[], l52[], l2[], worst } or null. */
function gameSettled(S, g, sport, k, c, db) {
  const x = seriesC(seriesOfGame(g), c, sport); if (!x || !Number.isFinite(x[k][x.n - 1])) return null;
  const P = SPEC[sport].P, R = x[k], St = settleBuilt(S, x, k, sport);
  const fr = flips(R), fs2 = flips(St), o = { n: x.n, fr: fr.fl, fs: fs2.fl, cr: fr.ch, cs: fs2.ch, sz: fs2.sz, calm: require('./calm').calmSeries(x, k, St), frh: flips(R, 0, x.n, 0.5 * db).fl, fsh: flips(St, 0, x.n, 0.5 * db).fl, lag: [], l52: [], l2: [], gap: [], worst: 0, set: St };
  for (let i = 0; i < x.n; i += 5) o.gap.push(Math.abs(St[i] - R[i]));
  for (const r of runsOf(R, db, x.n)) { let l = 900; for (let j = r.i; j < Math.min(x.n, r.i + 900); j++) if ((St[j] - (R[r.i] - r.dir * 0.5 * db)) * r.dir >= -1e-9) { l = j - r.i; break; }
    o.lag.push(l); const e = x.eL[r.i]; if (e < 0 || x.per[r.i] > P) o.l2.push(l); else if (e <= 120) o.l2.push(l); else if (e <= 300) o.l52.push(l); }
  for (let i = 0; i < x.n; i++) if (x.eL[i] <= 120) o.worst = Math.max(o.worst, Math.abs(St[i] - R[i]));
  return o;
}
/** A whole result → the published table's numbers per number and cadence. */
function table(S, games, sport, cs = [1, 5, 12]) {
  const res = {};
  for (const k of ['T', 'M']) {
    const db = S.sldRule(sport, k).db; res[k] = { db }; const Sc = {};
    for (const c of cs) {
      const acc = { g: 0, sec: 0, rawFl: 0, rawFlh: 0, rawCh: 0, fl: 0, flh: 0, ch: 0, sz: 0, gap: [], lag: [], l52: [], l2: [], worst: [] }, keep = [];
      for (const g of games) { const o = gameSettled(S, g, sport, k, c, db); keep.push(o && o.set); if (!o) continue;
        acc.g++; acc.sec += o.n; acc.rawFl += o.fr; acc.rawCh += o.cr; acc.rawFlh += o.frh; acc.fl += o.fs; acc.ch += o.cs; acc.sz += o.sz; acc.flh += o.fsh; for (const z of ['gap', 'lag', 'l52', 'l2']) for (const v of o[z]) acc[z].push(v); acc.worst.push(o.worst); }
      Sc[c] = keep;
      res[k][c] = { g: acc.g, rawFl: acc.rawFl / acc.g, rawFlh: acc.rawFlh / acc.g, rawCh: acc.rawCh / acc.g, rawChMin: acc.rawCh / (acc.sec / 60), fl: acc.fl / acc.g, flh: acc.flh / acc.g, ch: acc.ch / acc.g, chMin: acc.ch / (acc.sec / 60), sz: acc.sz / Math.max(1, acc.ch), gapM: mean(acc.gap), gap95: q(acc.gap, 0.95), runs: acc.lag.length / acc.g, lagM: q(acc.lag, 0.5), lag95: q(acc.lag, 0.95), l52: [q(acc.l52, 0.95), acc.l52.length], l2: [q(acc.l2, 0.95), acc.l2.length], worst: [q(acc.worst, 0.5), q(acc.worst, 0.95), acc.worst.reduce((a, b) => Math.max(a, b), 0)] };
    }
    if (Sc[1]) for (const c of cs.filter(c => c !== 1)) { const d = []; let w = 0, t = 0; Sc[1].forEach((a, gi) => { const b = Sc[c][gi]; if (!a || !b) return; for (let i = 0; i < Math.min(a.length, b.length); i += 5) { const v = Math.abs(a[i] - b[i]); if (Number.isFinite(v)) { d.push(v); t++; if (v < 0.5 * db) w++; } } }); res[k][`agree${c}`] = { mean: mean(d), p95: q(d, 0.95), within: w / t }; }
  }
  return res;
}
module.exports = { SPEC, flips, runsOf, seriesC, settleBuilt, gameSettled, table, loadRule, seriesOfGame, r1 };

if (require.main === module) {
  const args = process.argv.slice(2), A = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const m = /^--([^=]+)=?(.*)$/.exec(a); return [m[1], m[2]]; })), files = args.filter(a => !a.startsWith('--'));
  if (!files.length || !A.sport) { console.error('usage: node tools/replay/settled.js <result with series> --sport=<s> [--file=<script copy>] [--c=1,5,12] [--json=<out>]'); process.exit(1); }
  const S = loadRule(A.file ? path.resolve(A.file) : path.join(__dirname, '..', '..', 'real-predictor.user.js'));
  const J = JSON.parse(fs.readFileSync(files[0], 'utf8')), games = (J.games || []).filter(g => seriesOfGame(g)), cs = (A.c || '1,5,12').split(',').map(Number), sport = A.sport;
  const res = table(S, games, sport, cs), f = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '—');
  for (const k of ['T', 'M']) { const r = res[k]; console.log(`${sport} ${k === 'T' ? 'total' : 'margin'} · deadband ${r.db} · ${r[cs[0]].g} games`);
    for (const c of cs) { const x = r[c]; console.log(`  c${c}: flips raw ${f(x.rawFl)} → ${f(x.fl)} · ≥½db raw ${f(x.rawFlh)} → ${f(x.flh)} · changes raw ${f(x.rawCh, 0)} (${f(x.rawChMin, 2)}/min) → ${f(x.ch)} (${f(x.chMin, 2)}/min) size ${f(x.sz, 2)} · gap ${f(x.gapM, 2)}/${f(x.gap95, 2)} · runs ${f(x.runs)} lag ${x.lagM}/${x.lag95} · 5:00–2:00 p95 ${x.l52[0]} (${x.l52[1]}) · last 2:00+OT p95 ${x.l2[0]} (${x.l2[1]}) · worst last2+OT ${f(x.worst[0], 2)}/${f(x.worst[1], 2)}/${f(x.worst[2], 2)}`); }
    for (const c of cs.filter(c => c !== 1)) { const a = r[`agree${c}`]; if (a) console.log(`  same headline: |S1−S${c}| ${f(a.mean, 3)}/${f(a.p95, 2)} within ½db ${f(100 * a.within)}%`); } }
  if (A.json) fs.writeFileSync(A.json, JSON.stringify(res));
}
