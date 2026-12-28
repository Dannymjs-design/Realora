// Feedback batch, Dec 27 2026, package H: a number that is far off can be reported (kept, copied), a big miss explained with numbers, a safer line of
// Claude's pick at its measured spread, the main screen's lines past the first six, a golfer below the first twenty.   node tests/v249_miss_log_unit.js [RP_FILE=<copy>]
'use strict';
process.env.TZ = 'America/New_York';
const { load, check, done, hasName } = require('./_script'), { gitShow, noHistory } = require('./_git'), fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'), has = hasName(SRC);
const T = async (n, f) => { let ok = false, w = ''; try { [ok, w] = await f(); } catch (e) { w = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); } check(n, !!ok, typeof w === 'string' ? w : JSON.stringify(w)); };
const cp = x => JSON.parse(JSON.stringify(x)), L0 = (names, store, o = {}) => load(names.filter(n => has(n.replace('~', ''))), store || {}, { src: SRC, ...o });
const BASE = gitShow('e5f88f3'); // (1.84.63 on main)
const P = (player, market, projection, lo, hi, line, pick, confidence) => ({ player, market, projection, range_low: lo, range_high: hi, line: String(line), pick, confidence });
const R = { nba: [P('A', 'Points', 27, 19, 35, 25.5, 'over', 58), P('A', 'Rebounds', 7.8, 5, 11, 7.5, 'over', 55), P('B', 'Assists', 8.2, 5, 12, 8.5, 'under', 56), P('C', '3-Pointers Made', 2.6, 1, 5, 2.5, 'over', 54), P('F', '1st Half Points', 13, 8, 18, 12.5, 'over', 55)],
  nhl: [P('A', 'Shots on Goal', 3.4, 2, 5, 2.5, 'over', 66), P('C', 'Saves', 27, 21, 33, 26.5, 'over', 56), P('D', 'Hits', 2.8, 1, 5, 2.5, 'over', 57)],
  soccer: [P('A', 'Shots', 2.9, 1, 5, 2.5, 'over', 57), P('B', 'Tackles', 2.4, 1, 4, 2.5, 'under', 55), P('C', 'Passes', 62, 48, 76, 58.5, 'over', 60)],
  nfl: [P('Q', 'Passing Yards', 248, 190, 306, 239.5, 'over', 58), P('W', 'Receptions', 5.1, 3, 8, 5.5, 'under', 56)] };
const predOf = sp => ({ winner: { team: 'HOM', win_probability: 55 }, projected_score: { away: 2, home: 3 }, team_picks: [], player_props: cp(R[sp]), summary: 's' });
(async () => {
  // ================================================================ 1 — a safer line of Claude's pick at its measured spread
  const F1 = ['fillAlts', 'calibrateScriptAlts', 'withRefs', 'altMs', 'altAs', 'propChance', 'mpCard', 'supportOf'], OF = { settings: { minConf: 60, learn: true } };
  const N = L0(F1, cp(OF)), B = BASE ? load(F1.filter(n => hasName(BASE)(n)), cp(OF), { src: BASE }) : null;
  if (!B) noHistory('e5f88f3'); else {
    await T('1a a typical reading: safer lines move, each less sure or further out; no pick\'s own number moves', () => { const out = []; let n = 0, bad = 0; for (const sp in R) { const a = predOf(sp), b = predOf(sp); B.fillAlts(a, sp, 'x', 60, 1, { n: 0 }); N.fillAlts(b, sp, 'x', 60, 1, { n: 0 });
      a.player_props.forEach((t, i) => { const u = b.player_props[i], o = /over/i.test(u.alt_line || ''), l = x => +(/-?[\d.]+/.exec(x.alt_line || '') || [NaN])[0]; if (t.confidence !== u.confidence || t.line !== u.line || t.projection !== u.projection) bad++; if (t.alt_line === u.alt_line && t.alt_confidence === u.alt_confidence) return; n++; if (!(t.alt_line === u.alt_line ? u.alt_confidence < t.alt_confidence : !u.alt_line || !t.alt_line || (o ? l(u) < l(t) : l(u) > l(t)))) { bad++; out.push([t.market, t.alt_line, t.alt_confidence, u.alt_line, u.alt_confidence]); } }); }
      return [n >= 8 && !bad, [n, bad, out]]; });
    await T('1b what a review is sent: the same words and fields, the safer lines\' digits alone moved', () => { let moved = 0; for (const sp in R) { const a = predOf(sp), b = predOf(sp); B.fillAlts(a, sp, 'x', 60, 1, { n: 0 }); N.fillAlts(b, sp, 'x', 60, 1, { n: 0 }); const x = JSON.stringify(B.withRefs(a), null, 1).split('\n'), y = JSON.stringify(N.withRefs(b), null, 1).split('\n'); if (x.length !== y.length) return [false, [sp, x.length, y.length]];
      for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) { moved++; if (!/^\s*"alt_(?:confidence|line)": /.test(x[i]) || x[i].replace(/[\d.]+/g, '#') !== y[i].replace(/[\d.]+/g, '#')) return [false, [sp, x[i], y[i]]]; } } return [moved >= 8, moved]; });
  }
  await T('1c the price of a safer line is the spread it was made with (its card, its support)', () => { const t = cp(R.nba[1]), p = { player_props: [t], team_picks: [] }; N.fillAlts(p, 'nba', 'x', 60, 1, { n: 0 }); const c = 100 * N.propChance(N.altAs(t), t.alt_line, true); return [t.alt_ph > 1 && Math.abs(c - t.alt_confidence) <= 2, [t.alt_line, t.alt_confidence, c, t.alt_ph]]; });
  await T('1d the record\'s own cut of safer lines is not put on top of the measured spread; a line without it is cut as before', () => { const S = { games: 40, calibV: 2, rec: {}, calib: {}, calibScript: Object.fromEntries(['60-64', '65-69', '70-74', '75-79', '80-84', '85-89', '90+'].map((k, i) => [k, { n: 90, r: 40, hit: 45, sum: 90 * (62 + 5 * i) }])), statErr: {}, playbook: [] };
    const mk = (alt_ph) => ({ player: 'A', market: 'Rebounds', line: '7.5', pick: 'over', confidence: 55, projection: 7.8, alt_line: 'Over 4.5', alt_confidence: 82, alt_auto: true, ...(alt_ph ? { alt_ph } : {}) }), a = mk(1.4), b = mk(0); N.calibrateScriptAlts({ player_props: [a, b], team_picks: [] }, 'nba', S); return [a.alt_confidence === 82 && b.alt_confidence < 82, [a.alt_confidence, b.alt_confidence]]; });
  await T('1e …nor the three numbers\' step for safer lines, below nought; above it, it counts', () => { const F = { g: 0, l: 0, k: 1, s: [-0.3, 9] }, G = { ...F, s: [0.3, 9] }, q = (f, ms) => N.mpCard(f, 80, {}, { s: 1, ms }); return [q(F, true) === 80 && q(F, false) < 80 && q(G, true) > 80 && q(G, true) === q(G, false), [q(F, true), q(F, false), q(G, true)]]; });
  // ================================================================ 2 — the main screen: the lines of the games past the first six come by themselves
  { const { World, run, clock, wait } = require('./_hm_world'), C = clock(Date.parse('2026-12-23T22:00:00Z')) /* 5 PM in New York */, NM = ['hmGames', 'hmLines', 'hmTurn'], O = L => L.map((p, i) => [p, i]).filter(x => /odds.markets/.test(x[0])), gid = p => /gameId=(\d+)/.exec(p)[1];
    const W = World({ sports: { nba: { games: 15, sides: 30, per: 7, notes: [] }, nhl: { games: 14, sides: 32, per: 7, start: 1 } } }), store = {}, S = await run(W, NM, { clock: C, store, more: 1 });
    const go = async (S, mins) => { for (let i = 0; i < mins * 4; i++) { C.skip(15e3); await S.rest(); } }; S.show(); await S.rest(); const n0 = O(S.calls).length;
    await T('2a at the opening the first six alone, as ever; nothing else is waiting', () => [n0 >= 6 && n0 <= 7, n0]);
    await go(S, 14); const L = O(S.calls), g = [...S.hmGames('nba'), ...S.hmGames('nhl')], by = id => g.find(x => x.id === id), more = L.slice(n0), t0 = Date.now();
    await T('2b then the others by themselves, the soonest first, each once, none twice', () => { const t = more.map(x => by(gid(x[0])).t); return [more.length >= 12 && t.every((x, i) => !i || x >= t[i - 1]) && new Set(L.map(x => x[0])).size === L.length, [more.length, t.map(x => new Date(x).toISOString().slice(11, 16)).join(' ')]]; });
    await T('2c one at a time, two a minute at most', () => { const at = L.map(x => S.at[x[1]]).slice(n0 - 1); return [at.slice(1).every((x, i) => x - at[i] >= 29.5e3), at.slice(1).map((x, i) => Math.round((x - at[i]) / 1e3))]; });
    await go(S, 12); await T('2d twenty an evening at most, a reload and another tab counted with it', async () => { const a = O(S.calls).length - 6 /* (the first six) */, S2 = await run(W, NM, { clock: C, store, more: 1 }); S2.show(); await S2.rest(); const b0 = O(S2.calls).length; await go(S2, 4); return [a === 20 && O(S2.calls).length === b0, [a, b0, O(S2.calls).length]]; });
    await T('2e only games of the next six hours', () => [more.every(x => by(gid(x[0])).t - t0 <= 6 * 3600e3 + 9e5), more.length]);
    const S3 = await run(W, NM, { clock: C, more: 1 }); S3.show(); await S3.rest(); const n3 = O(S3.calls).length; S3.view.sx = null; S3.hmClose(); await go(S3, 3); await T('2f only while the main screen shows', () => [O(S3.calls).length === n3, [n3, O(S3.calls).length]]);
    const W4 = World({ sports: { nba: { games: 15, sides: 30, per: 7, notes: [] } } }), S4 = await run(W4, NM, { clock: C, more: 1 }); S4.show(); await S4.rest(); const n4 = O(S4.calls).length; W4.tamper = p => (/odds.markets/.test(p) ? { st: 429, body: {} } : undefined); await go(S4, 5); await T('2g Real asks to slow down: one ask, and everything stops as ever', () => [O(S4.calls).length === n4 + 1 && S4.HM.stop === 'slow', [n4, O(S4.calls).length, S4.HM.stop]]); }
  done();
})();
