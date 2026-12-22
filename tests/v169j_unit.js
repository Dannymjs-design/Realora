// 1.69.0 (j) — the line a tile names at your bar held steady. The user, Dec 17 2026, DSU @ WIS: "And lines under it still goes up and
//   down. It went from under 150. To under 148 just back and forth making the user debating on what to choose. I don't like that". The
//   watcher of DSU @ WIS saw the Total tile's Under past the bar go 147.5 → 149.5 → 150.5 → 151.5 → 150.5 → 148.5 → 146.5 in 25 minutes.
//   Now the line named stays while it is still at the bar; a tighter one takes its place only LH_IN points past the bar for LH_DWELL; it
//   moves out only when it falls under the bar, and says so. The games are made up in Real's shapes.
// Run: node tests/v169j_unit.js   (RP_FILE=<another copy of the script> runs it on that one: on 1.68.0 the checks fail)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load17, check, done } = require('./_script'), { nrLoad } = require('./_n17013'), load0 = nrLoad(load17); // (1.70.13 (R): the readout beside a tile's line read back in 1.70.12's words — tests/_n17013.js)
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

// ── 1. the rule ──
{
  const S = load(['ladHold', 'ladHoldCoin', 'ladHoldMem', 'LH_IN', 'LH_DWELL'], {});
  // An Under's chance by its line (k: the line is k + 0.5) — the bar 85. "pcs" moves as the live number wobbles.
  let pcs = {}; const o = { ok: k => (pcs[k] ?? 0) >= 85, pc: k => pcs[k] ?? null, tighter: (a, b) => a < b, cands: (f, h) => { const r = []; for (let k = f; k < h; k++) r.push(k); return r; }, B: 85 };
  const first = () => { for (let k = 140; k < 160; k++) if (o.ok(k)) return k; return null; };
  const at = (p, t) => { pcs = p; return S.ladHold ? S.ladHold('nba:1|tU', first(), o, t) : { k: null }; };
  const t0 = 1e12;
  const a = at({ 147: 84, 148: 86, 149: 89, 150: 91 }, t0);
  T('1. the first draw names the first line at the bar (Under 148.5)', () => [a.k === 148 && !a.out, a]);
  const b = at({ 147: 86, 148: 88, 149: 90, 150: 92 }, t0 + 5000), c = at({ 147: 83, 148: 85.5, 149: 89, 150: 91 }, t0 + 10000), d = at({ 147: 86, 148: 88, 149: 90, 150: 92 }, t0 + 15000);
  T('2. the number wobbles: Under 147.5 at 86% (under the bar + LH_IN), then 83%, then 86% — the tile keeps naming Under 148.5', () => [b.k === 148 && c.k === 148 && d.k === 148, [b.k, c.k, d.k]]);
  const e1 = at({ 147: 89, 148: 92, 149: 94 }, t0 + 20000), e2 = at({ 147: 89, 148: 92, 149: 94 }, t0 + 20000 + 31000);
  T('3. a tighter line 3+ points past the bar for 30 s takes its place: Under 147.5 at 89% — not at once, after LH_DWELL', () => [e1.k === 148 && e2.k === 147 && S.LH_IN === 3 && S.LH_DWELL === 30000, [e1.k, e2.k]]);
  const f1 = at({ 147: 82, 148: 86, 149: 90 }, t0 + 60000);
  T('4. the named line falls under the bar (Under 147.5 at 82%): the next out is named, and why is said — { k: 147, pc: 82 }', () => [f1.k === 148 && f1.out && f1.out.k === 147 && f1.out.pc === 82, f1]);
  const f2 = at({ 147: 86, 148: 89, 149: 91 }, t0 + 65000);
  T('…and it does not come straight back when the out line is at 86% again (the back and forth the user saw)', () => [f2.k === 148, f2]);
  T('(guard) the score settles the named line (no chance): the first line at the bar, nothing said', () => { const r = (pcs = { 146: 90 }, S.ladHold('nba:1|tX', 150, { ...o, ok: k => k === 150 }, t0)); pcs = { 146: 90 }; const r2 = S.ladHold('nba:1|tX', 146, o, t0 + 1000); return [r.k === 150 && r2.k === 146 && !r2.out, [r, r2]]; });
  T('5. the line near an even chance: Over 140.5 stays while the number is within 2 of it and the score hasn\'t passed it', () => { const x = [S.ladHoldCoin('c', 140, () => true), S.ladHoldCoin('c', 141, () => true), S.ladHoldCoin('c', 139, () => true), S.ladHoldCoin('c', 142, () => true), S.ladHoldCoin('c', 143, () => false)]; return [JSON.stringify(x) === '[140,140,140,142,143]', x]; });
}

// ── 2. on the tiles ──
{
  const NM = { a: ['DSU', 'Delaware St', 'Delaware State Hornets'], h: ['WIS', 'Wisconsin', 'Wisconsin Badgers'] };
  const g = { id: 77, sport: 'ncaaw', season: 2027, status: 'inprogress', isClosed: false, awayTeamId: 2169, homeTeamId: 275, period: 4, periodName: '4', timeRemainingMinutes: 7, timeRemainingSeconds: 46, awayTeamScore: 30, homeTeamScore: 84,
    awayTeam: { id: 2169, sport: 'ncaaw', key: 'DSU', name: 'Delaware St' }, homeTeam: { id: 275, sport: 'ncaaw', key: 'WIS', name: 'Wisconsin' } };
  const r = { at: Date.now() - 2 * 3600e3, ver: 'test', kind: 'pre', sport: 'ncaaw', label: 'DSU @ WIS', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
    pred: { summary: 's', winner: { team: 'WIS', win_probability: 97 }, projected_points: { away: 50, home: 82 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] } };
  const S = load(['cur', 'settings', 'ladTot', 'ladSpread', 'ladHoldMem'], { settings: { minConf: 60, totalsHigh: true } });
  Object.assign(S.cur, { sport: 'ncaaw', key: 'ncaaw:77', gameId: 77, watch: { sport: 'ncaaw', id: 77 }, game: g, data: r, preds: { pre: r, live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });
  const under = () => { const h = txt(S.ladTot(r)?.html); const m = /Under (\d+\.5) (\d+)% ← the line past the 85% bar now/.exec(h); return m ? [+m[1], +m[2], h] : [null, null, h]; };
  const [u0, p0, h0] = under();
  T('6. the Total tile names its Under past the bar (the first, the first time)', () => [u0 != null, h0.slice(0, 300)]);
  if (S.ladHoldMem) S.ladHoldMem.set('ncaaw:77|tU', { k: u0 + 1.5, c: null, out: null }); // (as if the tile had named a line one point looser a moment ago — still past the bar)
  const [u1, , h1] = under();
  T('…a line it named before that is still past the bar stays named (Under ' + (u0 + 2) + '), never the line a wobble made first', () => [u1 === u0 + 2, h1.slice(0, 300)]);
  if (S.ladHoldMem) S.ladHoldMem.set('ncaaw:77|tU', { k: u0 - 6.5, c: null, out: null }); // (a line well under the bar now)
  const [u2, , h2] = under();
  T('…a named line under the bar now moves out to the first past it, and the tile says so: "Under N fell to M% — the line past the bar moved out"', () => [u2 === u0 && new RegExp(`Under ${u0 - 6} fell to \\d+% — the line past the bar moved out`).test(h2), h2.slice(0, 400)]);
  const sp = () => txt(S.ladSpread(r)?.html), s0 = sp(), m0 = /WIS ([−+][\d.]+) \d+% ← the first line at your 60% bar now/.exec(s0);
  T('7. the Spread tile: its line at your bar held the same way — a looser line named a moment ago, still at the bar, stays ("the line at your 60% bar now", no longer "first")', () => {
    if (!m0) return [false, s0.slice(0, 300)];
    const v0 = +m0[1].replace('−', '-'); if (S.ladHoldMem) S.ladHoldMem.set('ncaaw:77|sh', { k: v0 + 2, c: null, out: null });
    const s1 = sp(); const want = v0 + 2, w = `${want > 0 ? '+' : '−'}${Math.abs(want)}`; return [new RegExp(`WIS ${w.replace('+', '\\+')} \\d+% ← the line at your 60% bar now`).test(s1), s1.slice(0, 300)];
  });
}
done();
