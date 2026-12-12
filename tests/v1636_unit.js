// 1.63.6 — the user's own 🔧 report of Dec 12 (v1.63.4): each defect in it, with a check that fails on the build before the fix.
// Plain Node: node tests/v1636_unit.js (V1636_FILE=<an older script> to run the checks against it).
// The games and numbers below are made up, shaped like Real's feed and the games in the report.
'use strict';
const path = require('path');
const { load } = require('./_script');
const FILE = process.env.V1636_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${typeof got === 'string' ? got : JSON.stringify(got)}`}`); };
const L0 = (names, store = {}, opts = {}) => { try { return load(names, store, { file: FILE, ...opts }); } catch (e) { return { err: String(e).slice(0, 200) }; } };
const tryV = f => { try { return f(); } catch (e) { return { err: String(e).slice(0, 200) }; } };
const tx = r => (r && !r.err ? `${r.done || Math.round(r.p * 1000) / 10 + '%'} ${r.txt}` : r && r.err);

// ===================================================================== 1 — "FCA to score again" · No: goals after the reading only
{
  const S = L0(['trackPick', 'settleOf', 'cur', 'settings'], { settings: { minConf: 60, totalsHigh: false } });
  const NM = { a: ['FCA', 'Augsburg', 'FC Augsburg'], h: ['BVB', 'Dortmund', 'Borussia Dortmund'] };
  const g = (st, a, h, per, m) => ({ id: 777, sport: 'soccer', status: st, isClosed: st === 'final', period: per, periodName: per >= 2 ? '2nd Half' : '1st Half', timeRemainingMinutes: m, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 8, homeTeamId: 10, awayTeam: { key: 'FCA', name: 'Augsburg' }, homeTeam: { key: 'BVB', name: 'Dortmund' } });
  const pick = (market, pk) => ({ market, pick: pk, team: 'FCA', confidence: 70, reason: 'r', against: 'a' });
  const rec = picks => ({ sport: 'soccer', label: 'FCA @ BVB', kind: 'live', at: Date.now() - 3600e3, frac: 0.45, fracRaw: 0.45, names: NM, live: { away: 1, home: 1, pnum: 2, period: '2nd Half', clock: '50:00' }, pred: { projected_points: { away: 1.4, home: 2.1 }, team_picks: picks, player_props: [] } });
  const settle = (picks, gm) => (S.err ? S.err : tryV(() => Object.fromEntries((S.settleOf(rec(picks), 'soccer', gm, null, true)?.picks || []).map(x => [x.ref, x.done]))));
  const tp = (t, gm) => { if (S.err) return { err: S.err }; Object.assign(S.cur, { game: gm, sport: 'soccer', liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: null }); return tryV(() => S.trackPick(t, false, rec([t]), gm, [])); };
  const a = settle([pick('FCA to score again', 'No')], g('final', 1, 2, 2, 90));
  check('1: "FCA to score again" · No, read at 1-1, final 1-2 (FCA never scored after it) — Real\'s final box settles it won (it said lost: "FCA have scored")', a && a.T1 === 'won', a);
  const b = tp(pick('FCA to score again', 'No'), g('inprogress', 1, 1, 2, 60));
  check('…and live, at the reading\'s own 1-1, it is open and priced — never "lost" the moment it was made', !!b && !b.err && !b.done && b.p > 0.4 && b.p < 1, tx(b));
  const c = settle([pick('FCA to score again', 'No')], g('final', 2, 2, 2, 90));
  check('…FCA scoring after the reading (2-2) loses it (a guard)', c && c.T1 === 'lost', c);
  const d = settle([pick('FCA to score', 'No')], g('final', 1, 2, 2, 90));
  check('…a plain "FCA to score" · No still counts the goal before the reading (a guard)', d && d.T1 === 'lost', d);
  const e = settle([pick('FCA to score next', 'Yes')], g('final', 1, 2, 2, 90));
  check('1b: "FCA to score next" · Yes, read at 1-1, final 1-2 — BVB scored next: lost (it said won: "FCA have scored")', e && e.T1 === 'lost', e);
  const f = settle([pick('FCA to score next', 'Yes')], g('final', 2, 2, 2, 90));
  check('…both sides scored after the reading — the order is the review\'s, not the box\'s (left open)', f && !f.err && f.T1 === undefined, f);
  const W = L0(['gameWindow']), w = W.err ? W.err : tryV(() => ['fca to score again no', 'fca to score again in the 2nd half yes', 'another goal yes'].map(x => (W.gameWindow(x, 'soccer', rec([]), 0.45) || {}).what || null));
  check('…the window of "to score again" / "another goal" is the rest of the game from the reading; a part of the game in its words keeps that part\'s (2nd half)', Array.isArray(w) && w[0] === 'rest of the game' && w[1] === '2nd half' && w[2] === 'rest of the game', w);
}

// ===================================================================== 2 — a both-sides shots-on-target total in the combos
{
  const S = L0(['sgpBuild', 'supportOf', 'tagBets', 'fracLeftRaw', 'goalCurve', 'cur', 'settings', 'trackPick', 'diag'], { settings: { minConf: 60, learn: true, totalsHigh: false } });
  const run = (picks, saves) => {
    if (S.err) return { err: S.err };
    return tryV(() => {
      const fx = require('./_sgp_fx')(S, 60), F = fx.FX.soccer();
      F.team_picks = picks;
      for (const p of F.proj) if (/Leno|Vicario/.test(p.player)) p.stats[0].value = String(saves); // (the keepers' saves well under the sides' shots on target, less their goals)
      const m = fx.moment(F, 0.6); fx.lend(S, m); S.tagBets(m.pred, m.rec.names, 'soccer');
      for (const k of Object.keys(S.diag.items || {})) delete S.diag.items[k];
      const support = (t, p, al) => S.supportOf(t, p, al, m.rec, m.game, m.box);
      const out = S.sgpBuild(m.pred, null, { sport: 'soccer', names: m.rec.names, T: 60, recNow: m.rec, gameNow: m.game, data: { label: m.rec.label }, support, liveG: true, label: m.rec.label, at: 1, box: m.box });
      return { ok: out.ok, guard: out.drop.guard, notes: Object.values(S.diag.items || {}).filter(x => /disagreed/.test(x.kind)).map(x => x.detail) };
    });
  };
  const ts = (market, pk, team, proj, conf) => ({ market, pick: pk, team, counts: 'shots on target', projection: proj, confidence: conf, reason: 'r', against: 'a' });
  const r = run([ts('Total Shots On Target (both sides)', 'Over 6.5', 'game', 9.6, 80)], 2.2);
  check('2: "Total Shots On Target (both sides): Over 6.5" — the simulation holds the total to the sides\' own numbers, so it agrees with the tracker (it was set aside: "simulated 62%, the tracker 83%")', !!r && !r.err && r.ok.includes('T1') && r.guard === 0, r);
  const r2 = run([ts('FUL Shots on Target', 'Over 2.5', 'FUL', 5.6, 70)], 2.2);
  check('…a side\'s own line a leg too (a guard)', !!r2 && !r2.err && r2.ok.includes('T1') && r2.guard === 0, r2);
  const r3 = run([ts('Total Shots On Target (both sides)', 'Over 6.5', 'game', 9.6, 80)], 3.6);
  check('…keepers whose saves agree with the shots: a leg as before (a guard)', !!r3 && !r3.err && r3.ok.includes('T1') && r3.guard === 0, r3);
}

// ===================================================================== 3 — a note during a game's first reading names the game
{
  const S = L0(['note', 'diag', 'cur', 'emptyPreds']);
  const s = S.err ? S.err : tryV(() => {
    Object.assign(S.cur, { sport: 'soccer', data: null, preds: S.emptyPreds(), game: { id: 5, sport: 'soccer', status: 'inprogress', isClosed: false, period: 1, periodName: '1st Half', timeRemainingMinutes: 37, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'PAR', name: 'Paris FC' }, homeTeam: { key: 'PSG', name: 'Paris SG' } } });
    S.note('A test kind', 'detail');
    return Object.values(S.diag.items).find(x => x.kind === 'A test kind')?.samples?.[0] || '';
  });
  check('3: a note made while the game on screen has no reading yet names it from Real\'s game ("soccer PAR @ PSG (live 0-1 …)" — it was "soccer  (live 0-1 …)")', typeof s === 'string' && /soccer PAR @ PSG \(live 0-1/.test(s), s);
}

// ===================================================================== 4 — "asleep" spans that touch are one
{
  const now = Date.UTC(2026, 11, 12, 19, 30), M = 60000, st = { awake: { at: now - 2 * M, since: now - 864e5, gaps: [[now - 7 * 60 * M, now - 7 * 60 * M + 18 * M], [now - 6 * 60 * M, now - 6 * 60 * M + 17 * M], [now - 6 * 60 * M + 17 * M, now - 5 * 60 * M]] } };
  const S = L0(['awakeOf', 'awakeTxt'], st);
  const w = S.err ? S.err : tryV(() => S.awakeOf(now));
  check('4: two sleeps with one beat between (12:37–12:54, 12:54–1:34) are one stretch (12:37–1:34) — two left, not three', !!w && Array.isArray(w.gaps) && w.gaps.length === 2 && w.gaps[1][0] === now - 6 * 60 * M && w.gaps[1][1] === now - 5 * 60 * M, w && w.gaps);
  const st2 = { awake: { at: now - 2 * M, since: now - 864e5, gaps: [9, 7, 5, 3, 1].map(h => [now - h * 60 * M, now - h * 60 * M + 10 * M]) } };
  const S2 = L0(['awakeTxt'], st2), t = S2.err ? S2.err : tryV(() => S2.awakeTxt(now));
  check('…with more than three, the "…" stands for the earlier ones — before the last three, never after them', typeof t === 'string' && /\(…, /.test(t) && !/, …\)/.test(t), t);
}

// ===================================================================== 5 — "to lead at half-time": a level half is no lead
{
  const S = L0(['readPrice', 'cur', 'settings', 'fracLeftRaw'], { settings: { minConf: 60 } });
  const NM = { a: ['UCF', 'Central Florida', 'Knights'], h: ['IU', 'Indiana', 'Hoosiers'] };
  const g = { id: 9, sport: 'ncaam', status: 'inprogress', isClosed: false, period: 1, periodName: '1st Half', timeRemainingMinutes: 0, timeRemainingSeconds: 44, awayTeamScore: 36, homeTeamScore: 38, awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'UCF' }, homeTeam: { key: 'IU' } };
  const r = S.err ? S.err : tryV(() => {
    const fr = S.fracLeftRaw(g, 'ncaam'), rec = { sport: 'ncaam', names: NM, frac: fr, fracRaw: fr, live: { away: 36, home: 38, pnum: 1, period: '1st Half', clock: '0:44' }, pred: { projected_points: { away: 75.9, home: 80.9 }, team_picks: [], player_props: [] } };
    Object.assign(S.cur, { game: g, sport: 'ncaam', liveBox: [], liveTeamBox: [], livePeriods: null });
    return ['IU', 'UCF'].map(k => S.readPrice({ market: `${k} to lead at half-time`, probability: 50, team: k }, rec, g));
  });
  check('5: "IU to lead at half-time" and "UCF to lead at half-time" at 36-38 with 0:44 left leave room for a level half (they added to 100%: priced as the 1st half\'s moneyline, a level half a push)', Array.isArray(r) && r.every(Number.isFinite) && r[0] + r[1] < 0.97 && r[0] > 0.75 && r[1] < 0.1, r);
}

console.log(`${n} checks, ${bad} wrong`);
if (bad) process.exitCode = 1;
