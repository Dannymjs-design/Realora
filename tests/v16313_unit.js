// 1.63.13 — the user, on ASM 2-4 REN (Dec 13 2026): "this game our panel had a very bad reading of this game . very very bad , figure
// out what happened . on track just kept increasing and increasing after every goal as if its just there for not expecting volatility".
// What the watch log showed: the reading made at 57' (1-2) priced the rest at its own rate, and nothing the game did after — three goals
// and a dozen REN shots in the next half-hour — moved it until the end: an in-game reading's rest never learnt from the game after its
// moment (only a pre-game reading had the chances-created nudge, and goals ahead of the chances never raised it at all). Now every
// soccer reading's rest is each side's rate learnt from what the game has shown since the reading (gameOpen). The fixtures are made up.
// Run: node tests/v16313_unit.js   (V16313_FILE = an older copy runs it on one)
'use strict';
const { load } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.V16313_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${JSON.stringify(got)}`}`); };
const part = (what, fn) => { try { fn(); } catch (e) { check(`${what} (this part could not run)`, false, String((e && e.stack) || e).slice(0, 300)); } };
let X = null; try { X = load(['trackPick', 'cur', 'fracLeftRaw', 'goalCurve', 'settings', 'goalsModel'], { settings: { minConf: 60 } }, { file: FILE }); } catch (e) { check('loads', false, String(e)); }
let O = null; try { O = load(['gameOpen'], { settings: { minConf: 60 } }, { file: FILE }).gameOpen; } catch { O = null; }
const F = require('./_sgp_fx')(X, 60);
const P = st => (st && Number.isFinite(st.p) ? st.p : null);
const xgBox = (tb, xa, xh) => tb.map(t => ({ ...t, statValues: [...t.statValues.filter(v => v.label !== 'xG'), { label: 'xG', value: t.teamId === 1 ? xa : xh }] }));

part('the rate learns from the game since an in-game reading', () => {
  const r = F.moment(F.FX.soccer(), 33 / 90), rec = { ...r.rec, at: 1700000000000, kind: 'live', xg0: [0.4, 1.2] };
  Object.assign(r.game, { awayTeamScore: r.rec.live.away, homeTeamScore: r.rec.live.home });
  const later = (xa, xh, ga = 0, gh = 0) => {
    const m = F.moment(F.FX.soccer(), 18 / 90); F.lend(X, m);
    const g = { ...m.game, awayTeamScore: rec.live.away + ga, homeTeamScore: rec.live.home + gh };
    Object.assign(X.cur, { data: rec, preds: { pre: null, live: rec }, game: g, sport: 'soccer', key: 'soccer:7', liveTeamBox: xgBox(m.tb, xa, xh) });
    const L = rec.live.away + rec.live.home + ga + gh + 1.5, st = X.trackPick({ market: 'Total Goals', pick: `Over ${L}`, team: 'game', counts: 'score', confidence: 60, reason: '' }, false, rec, g, null);
    return { p: P(st), more: st && st.nums ? +st.nums.more : null };
  };
  const quiet = later(0.45, 1.3), open = later(1.2, 2.9);
  check('1a: after the 57\' reading, a side piling up chances (xG since) — the goals still to come rise (they were the reading\'s rate whatever the game did)', quiet.more != null && open.more != null && open.more > quiet.more * 1.06, { quiet, open });
  const g2 = later(0.7, 2.0, 1, 1), g0 = later(0.7, 2.0, 0, 0); // (a goal each: the margin, so the game state, as it was)
  check('1b: goals since the reading count too, beside the chances (a third of their weight) — an open game expects a little more', g2.more != null && g0.more != null && g2.more > g0.more * 1.01, { g2, g0 });
});
part('gameOpen: bounded, chances before goals', () => {
  const o = O; if (!o) throw new Error('no gameOpen');
  check('2a: nothing shown beyond what was expected — the rate stays', Math.abs(o(0.8, 0.8, 0.8) - 1) < 1e-9 && o(0.8, 1, null) > 1 && o(0, 0, 0) === 1);
  check('2b: three goals from little xG count less than the same three as chances', o(0.5, 3, 0.4) < o(0.5, 0, 3) && o(0.5, 3, 0.4) > 1);
  check('2c: bounded — a flurry never more than half again, a dead game never under three-quarters', o(0.2, 9, 9) === 1.5 && o(5, 0, 0) === 0.75);
});
part('the goals model: three early goals from little xG raise the rest a little, never to "three more"', () => {
  const sched = (sc, home) => sc.map(([u, t], i) => ({ g: 100 + i, s: 2026, sc: `${Math.max(u, t)}-${Math.min(u, t)}`, o: u > t ? 'W' : u < t ? 'L' : 'D', opp: 50 + i, v: home(i) ? 'vs' : '@', d: 'x' }));
  const A = [[2, 1], [1, 1], [3, 0], [1, 2], [2, 0], [1, 1], [2, 2], [0, 1], [3, 1], [2, 1], [1, 0], [1, 2]], H = [[0, 1], [1, 1], [1, 2], [0, 2], [2, 1], [1, 1], [0, 0], [1, 3], [1, 2], [2, 2], [0, 1], [1, 1]];
  const d = { game: { id: 1, sport: 'soccer', season: 2026, awayTeamId: 1, homeTeamId: 2, status: 'scheduled' }, teamIds: [1, 2], live: false, deep: {}, extra: {}, flow: { sched: { 1: sched(A, i => i % 2 === 0), 2: sched(H, i => i % 2 === 1) }, sums: {} } };
  const pre = X.goalsModel(d).pre, tb = (xa, xh) => [{ teamId: 1, statValues: [{ label: 'xG', value: xa }] }, { teamId: 2, statValues: [{ label: 'xG', value: xh }] }];
  const live = s => X.goalsModel({ ...d, live: true, game: { ...d.game, status: 'inprogress', period: 1, periodName: '1st Half', timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 1 }, stats: { gameBoxScore: { teamBoxScores: s } } }).live;
  const lo = live(tb(0.55, 0.12)), hi = live(tb(1.6, 0.9));
  const rl = lo.rest[0] + lo.rest[1], rh = hi.rest[0] + hi.rest[1], left = (pre.a + pre.h) * (1 - X.goalCurve(9 / 90));
  check('3: 2-1 after 9\' from 0.67 xG: about the pre-match rate for what\'s left; from 2.5 xG, more', rl > left * 0.95 && rl < left * 1.15 && rh > rl, { rl: +rl.toFixed(2), rh: +rh.toFixed(2), left: +left.toFixed(2) });
});
part('an in-game soccer reading keeps the chances created at its moment', () => {
  const src = fs.readFileSync(FILE, 'utf8');
  check('4: run() saves xg0 with an in-game soccer reading (what the game shows after is counted from there)', /if \(liveG && sport === 'soccer'\) \{ const xgOf = id => teamStatValue\(data\.stats\?\.gameBoxScore\?\.teamBoxScores, id, \[\['xG'\]\]\)[^\n]*recNow\.xg0 = \[\+x0a, \+x0h\]/.test(src));
});
// The review of 1.63.13 — each finding with a check that fails on the build before its fix.
const track = (rec, g, tb) => { Object.assign(X.cur, { data: rec, preds: { pre: null, live: rec }, game: g, sport: 'soccer', key: 'soccer:7', liveTeamBox: tb }); const L = (+g.awayTeamScore || 0) + (+g.homeTeamScore || 0) + 1.5, st = X.trackPick({ market: 'Total Goals', pick: `Over ${L}`, team: 'game', counts: 'score', confidence: 60, reason: '' }, false, rec, g, null); return st && st.nums ? +(+st.nums.more).toFixed(4) : null; };
part('review: the saved reading carries xg0, and only from a box with xG', () => {
  const src = fs.readFileSync(FILE, 'utf8');
  check('5a: the reading saved (not only run()\'s working copy) keeps the chances at its moment', /reds: reds0, \.\.\.\(recNow\.xg0 \? \{ xg0: recNow\.xg0 \} : \{\}\)/.test(src));
  check('5b: a box with goals and no xG yet saves no xg0 (the whole game\'s chances would later count as "since")', /recNow\.xg0 = \[\+x0a, \+x0h\]/.test(src) && /x0a != null && x0h != null && \(\+x0a \+ \+x0h > 0 \|\| /.test(src));
});
part('review: nothing is learnt where nothing has been played since', () => {
  const r = F.moment(F.FX.soccer(), 33 / 90); F.lend(X, r); const rec = { ...r.rec, at: 1700000000000, kind: 'live', xg0: [0.4, 1.2] };
  const a = track(rec, r.game, xgBox(r.tb, 0.4, 1.2)), b = track(rec, r.game, xgBox(r.tb, 2.4, 3.9));
  check('5c: at the reading\'s own moment a box read later (more xG) changes nothing (it raised the rest)', a != null && a === b, { a, b });
  const m = F.moment(F.FX.soccer(), 18 / 90); F.lend(X, m); const g = { ...m.game, madeUp: true, awayTeamScore: rec.live.away, homeTeamScore: rec.live.home + 1 };
  const c = track(rec, g, xgBox(m.tb, 0.45, 1.3)), d = track(rec, g, xgBox(m.tb, 2.5, 3.9));
  check('5d: a made-up later game (Wait for the drop\'s) learns nothing from today\'s box', c != null && c === d, { c, d });
});
part('review: xG under what it was then, and an in-game reading of the first minutes', () => {
  const r = F.moment(F.FX.soccer(), 33 / 90), rec = { ...r.rec, at: 1700000000000, kind: 'live', xg0: [0.9, 1.6] };
  const m = F.moment(F.FX.soccer(), 18 / 90); F.lend(X, m); const g = { ...m.game, awayTeamScore: rec.live.away + 1, homeTeamScore: rec.live.home };
  const low = track(rec, g, xgBox(m.tb, 0.3, 0.5)), none = track({ ...rec, xg0: undefined }, g, xgBox(m.tb, 0.3, 0.5));
  check('5e: xG now under xG then (a box of another moment) — the goals alone, as with no xG at all (it read as "no chances")', low != null && low === none, { low, none });
  const r2 = F.moment(F.FX.soccer(), 88.5 / 90), e0 = { ...r2.rec, at: 1700000000000, kind: 'live' };
  const m2 = F.moment(F.FX.soccer(), 60 / 90); F.lend(X, m2); const g2 = { ...m2.game, awayTeamScore: e0.live.away, homeTeamScore: e0.live.home };
  const withX0 = track({ ...e0, xg0: [0.8, 0.8] }, g2, xgBox(m2.tb, 0.9, 0.9)), noX0 = track({ ...e0, xg0: [0, 0] }, g2, xgBox(m2.tb, 0.9, 0.9));
  check('5f: an in-game reading made in the first minutes counts the chances from its own moment (its xg0), not from kick-off', withX0 != null && noX0 != null && withX0 < noX0, { withX0, noX0 });
});

part('review: the briefing names a rate moved by goals alone', () => {
  const src = fs.readFileSync(FILE, 'utf8');
  check('5g: with no xG in the box, Claude is told the goals so far moved the rate (it was a change with no words)', /× the goals so far against what was expected by now \(no xG in the box/.test(src));
});

console.log(`\n${n} checks, ${bad} wrong`);
process.exitCode = bad ? 1 : 0;
