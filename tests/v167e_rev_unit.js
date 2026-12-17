// 1.67.0 (e) — the review's findings on football on screen (fd*). Made-up games shaped like Real's /light and boxes, as v167e_unit.js:
//   §1 the clock-kill priced from the moment the ball was first seen (e1): a 1st down seen at 1:40 with the other side out of timeouts
//      kneels it out at 1:37, 1:20 and 1:00 too — never a down counted as used while the next snap is also taken as at once
//   §2 a starter the reading had Questionable who is throwing: no "took … as the sample: its numbers may run low" (e2)
//   §3 the two-minute warning after a snap at 2:01 or 2:02 (e3), and the cut's 6 seconds more never bring back a warning already passed
//   §4 a drive the tab may have missed part of starts again: no "N yards since …" from a spot of another drive (e4)
//   §5 how the points came: only when the box's own score (its period rows) is the score now (e5)
//   §6 no distance from Real: no "& goal" made up, csDrive's own distance (e6)
//   §7 the drive's split on csDrive's own model: on 4th down in range the kick, no touchdown made up (e7)
//   §8 the kneel-out on the team numbers too — touchdowns, the Projections tab's rows (e8)
//   §9 the quarterback note gone at the final (e9)
//   node tests/v167e_rev_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, fn) => { let ok = false, got; try { const r = fn(); ok = !!r[0]; got = r[1]; } catch (e) { got = `threw: ${String(e && e.message).slice(0, 160)}`; } check(what, ok, got); };
const strip = h => String(h || '').replace(/<[^>]+>/g, '').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const near = (u, v, e = 1e-6) => Number.isFinite(u) && Number.isFinite(v) && Math.abs(u - v) <= e;

const NAMES = ['cur', 'view', 'liveBase', 'trackPick', 'projLive', 'csDrive', 'csFgMake', 'fdLook', 'fdNow', 'fdBall', 'fdLiveHtml', 'fdKneel', 'fdKneelNow', 'fdKneelCut', 'fdKneelTxt',
  'fdSpreadHtml', 'fdDriveTxt', 'fdMakeTxt', 'fdTotHtml', 'fdQbNote', 'fdMem'];
const NOW = Date.now();
const TF = [{ id: 31, key: 'KC', name: 'Chiefs' }, { id: 32, key: 'DEN', name: 'Broncos' }];
const NFL = (more = {}) => ({ id: 601, sport: 'nfl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 7, homeTeamScore: 10, awayTeamId: 31, homeTeamId: 32, awayTeam: TF[0], homeTeam: TF[1], season: 2026, seasonType: 'regular', awayTimeoutsLeft: 3, homeTimeoutsLeft: 3, ...more });
const RF = { sport: 'nfl', at: NOW - 7200e3, label: 'KC @ DEN', names: { a: ['KC', 'Chiefs'], h: ['DEN', 'Broncos'] }, frac: 1, fracRaw: 1, kind: 'pre',
  pred: { projected_points: { away: 24, home: 21 }, team_picks: [{ market: 'Total Points', pick: 'Over 44.5', team: 'game', counts: 'score', confidence: 60 }, { market: 'Total Touchdowns', pick: 'Over 5.5', team: 'game', counts: 'touchdowns', projection: 6.5, confidence: 60 }],
    team_stats: [{ team: 'KC', stat: 'Touchdowns', value: 4 }],
    player_props: [{ player: 'Pat Mahomes', market: 'Passing Yards', pick: 'over', line: '280.5', projection: 300, range_low: 240, range_high: 350, confidence: 60 }] } };
const ball = (side, down, togo, yte) => ({ additionalInfo: { possessionTeamId: side === 'a' ? 31 : 32, down, distanceToGo: togo, yardsToEndzone: yte } });
const clk = s => ({ timeRemainingMinutes: Math.floor(s / 60), timeRemainingSeconds: s % 60 });
const mk = (g, sport = 'nfl', opts = {}) => { const S = load(NAMES, {}, opts); Object.assign(S.cur, { sport, key: `${sport}:${g.id}`, watch: { sport, id: g.id }, game: g, data: RF, preds: { pre: { ...RF, sport } }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [] }); S.view.open = true; return S; };
const look = (S, g) => { S.cur.game = g; try { S.fdLook(g, 'nfl'); } catch { /* a build without it */ } return g; };
const row = (pid, teamId, first, last, pos, o) => ({ teamId, playerId: pid, position: pos, player: { id: pid, firstName: first, lastName: last, displayName: `${first} ${last}`, teamId, position: pos }, statValues: sv(o) });
const Q4 = (s, more = {}) => NFL({ period: 4, periodName: '4th', ...clk(s), awayTeamScore: 24, homeTeamScore: 20, ...more });

// ─────────────── §1 the clock-kill from the ball's first sighting (e1) ───────────────
{
  // KC 24-20, KC 1st & 10 at its own 30, DEN out of timeouts: Real's /light read at 1:40, then only the store's clock (the same ball)
  const S = mk(Q4(100, { ...ball('a', 1, 10, 70), awayTimeoutsLeft: 2, homeTimeoutsLeft: 0 }));
  look(S, S.cur.game);
  const at = s => { const g = look(S, Q4(s, { ...ball('a', 1, 10, 70), awayTimeoutsLeft: 2, homeTimeoutsLeft: 0 })); let k = null, c = null, w = ''; try { k = S.fdKneelNow(g, 'nfl'); c = S.fdKneelCut(g, 'nfl'); w = strip(S.fdSpreadHtml(g, 'nfl')); } catch { /* checked below */ } return { k, c, w }; };
  for (const s of [97, 80, 60]) {
    const r = at(s);
    T(`§1 1st down seen at 1:40, DEN out of timeouts, now ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}: still "KC can kneel it out" and the lines cut — the snap at once is taken at the sighting, no down counted twice${s === 60 ? ' (guard)' : ''}`, () => [r.k && r.k.ok && r.c && r.c.f === 0.03 && /KC can kneel it out — \d:\d\d left, DEN out of timeouts · the lines here are priced with it/.test(r.w), [r.k && { ok: r.k.ok, back: r.k.back, dn: r.k.dn }, r.c, r.w]]);
  }
  const g97 = Q4(97, { ...ball('a', 1, 10, 70), awayTimeoutsLeft: 2, homeTimeoutsLeft: 0 });
  T('…and liveBase\'s Over 44.5 at 44 holds its cut through the down (no saw-tooth: the same price at 1:37 as the kneel said at 1:40)', () => {
    S.cur.game = g97; const p = S.trackPick(RF.pred.team_picks[0], false, RF, g97, [], {}), p0 = S.trackPick(RF.pred.team_picks[0], false, RF, g97, [], { noEn: true });
    return [p && p0 && p.p < 0.02 && p0.p > 0.05, [p && p.p, p0 && p0.p]];
  });
  // a 3rd down read at 1:20, the clock now 0:40: priced from 1:20 with the snap at once — 0:37 back (never a 4th down taken as already come)
  const S2 = mk(Q4(80, { ...ball('a', 3, 10, 70), homeTimeoutsLeft: 0 })); look(S2, S2.cur.game);
  const g40 = look(S2, Q4(40, { ...ball('a', 3, 10, 70), homeTimeoutsLeft: 0 }));
  T('…a 3rd down read at 1:20, now 0:40: 0:37 back (the 4th down snapped at once after the 3rd\'s 39 s)', () => { const k = S2.fdKneelNow(g40, 'nfl'); return [k && !k.ok && k.back === 37, k && { ok: k.ok, back: k.back, dn: k.dn }]; });
  // the defence's timeouts as they were at the sighting: DEN with 1 at 1:40, Real's store shows 0 since (the down not read again)
  const S3 = mk(Q4(100, { ...ball('a', 1, 10, 70), homeTimeoutsLeft: 1 })); look(S3, S3.cur.game);
  const g95 = look(S3, Q4(95, { ...ball('a', 1, 10, 70), homeTimeoutsLeft: 0 }));
  T('…DEN had a timeout when the ball was read (1:40, 1st down) and Real shows none now: priced with the one it had — never a timeout taken away twice', () => { const k = S3.fdKneelNow(g95, 'nfl'), k1 = S3.fdKneel(100, 1, 1, 'nfl', false); return [k && k1 && k.ok === k1.ok && k.back === k1.back, [k && { ok: k.ok, back: k.back }, k1]]; });
}
// ─────────────── §2 a Questionable starter throwing (e2) ───────────────
{
  const A = 11, H = 22, TT = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } };
  const P = (id, name) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), position: 'QB', teamId: A });
  const brow = (p, tid, o) => ({ playerId: p.id, teamId: tid, player: p, position: 'QB', statValues: sv(o) });
  const gl = { id: 1, sport: 'nfl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 10, homeTeamScore: 7, awayTeamId: A, homeTeamId: H, awayTeam: TT[A], homeTeam: TT[H] };
  const S = mk(gl); Object.assign(S.cur, { key: 'nfl:1', liveBox: [brow(P(1, 'QB Allen'), A, { 'c/att': '12/18' })] });
  const r = { sport: 'nfl', kind: 'pre', label: 'ATA @ LEC', names: { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] }, pred: { projected_points: { away: 20, home: 21 } },
    qb: [{ s: 'a', ri: '1', rn: 'QB Allen', st: 'Questionable', out: false, ai: '12', an: 'QB Backup', n: 2, w: 1, l: 1, pf: 16.5, pa: 20.5 }] };
  const w = strip(S.fdQbNote(r));
  T('§2 QB Allen listed Questionable, throwing 12/18: no "may run low", no "took … as the sample" — the reading\'s sample was only for if he sat', () => [/QB Allen is throwing tonight \(12\/18\)/.test(w) && !/may run low|took QB Backup's starts as/.test(w) && /Questionable/.test(w), w]);
  const r2 = { ...r, qb: [{ s: 'a', ri: '1', rn: 'QB Allen', st: 'Day-To-Day', out: false, nx: 'QB Third', rel: 9 }] }, w2 = strip(S.fdQbNote(r2));
  T('…Day-To-Day with no other start (nx only): no "may run low" either', () => [/QB Allen is throwing tonight/.test(w2) && !/may run low/.test(w2), w2]);
  const r3 = { ...r, qb: [{ ...r.qb[0], st: 'Out', out: true }] }, w3 = strip(S.fdQbNote(r3));
  T('…Out and throwing: the reading took QB Backup\'s starts — its ATA numbers may run low (as before) (guard)', () => [/the reading had him Out and took QB Backup's starts as ATA's sample: its ATA numbers may run low/.test(w3), w3]);
}
// ─────────────── §3 the two-minute warning (e3) ───────────────
{
  const S = mk(NFL());
  T('§3 fdKneel: a snap at 2:01, 1st down, no timeouts — the warning stops the clock after it: not run out, about 0:35 back', () => { const k = S.fdKneel(121, 1, 0, 'nfl'); return [k && !k.ok && k.back === 35, k]; });
  T('…2:02 the same (the play ends under 2:00, the warning after it)', () => { const k = S.fdKneel(122, 1, 0, 'nfl'); return [k && !k.ok && k.back === 36, k]; });
  T('…2:01 with 1 timeout: the warning saves it — about 1:14 back', () => { const k = S.fdKneel(121, 1, 1, 'nfl'); return [k && !k.ok && k.back === 74, k]; });
  T('…2:30 and 2:00 as before (0:36, 1:52 with 3) (guard)', () => { const a = S.fdKneel(150, 1, 0, 'nfl'), b = S.fdKneel(120, 1, 3, 'nfl'); return [a && b && a.back === 36 && b.back === 112, [a, b]]; });
  const g = Q4(121, { ...ball('a', 1, 10, 70), homeTimeoutsLeft: 0 }), S2 = mk(g);
  T('…the Spread tile at 2:01, DEN out of timeouts: no "KC can kneel it out"', () => { const w = strip(S2.fdSpreadHtml(g, 'nfl')); return [!/can kneel it out/.test(w), w]; });
  // 1:58 (the warning passed), 1st down, DEN out of timeouts: the kneel runs out; the cut's check with 6 s more must not bring the warning back
  const g2 = Q4(118, { ...ball('a', 1, 10, 70), homeTimeoutsLeft: 0 }), S3 = mk(g2);
  T('…1:58, the warning passed, 1st down, DEN out of timeouts: runs out — and the lines are cut (the 6 s more keep the warning passed)', () => { const k = S3.fdKneelNow(g2, 'nfl'), c = S3.fdKneelCut(g2, 'nfl'); return [k && k.ok && c && c.f === 0.03, [k && { ok: k.ok, back: k.back }, c]]; });
}
// ─────────────── §4 a drive the tab may have missed part of (e4) ───────────────
{
  // DEN punts; KC 1st & 10 at its own 25 at 12:40 of the 2nd (seen begin) — then the tab looks again at 6:10: KC 1st & 10 at its own 40
  const S = mk(NFL({ ...ball('h', 4, 9, 60), ...clk(780) }));
  look(S, S.cur.game); look(S, NFL({ ...ball('a', 1, 10, 75), ...clk(760) }));
  look(S, NFL({ ...ball('a', 1, 10, 60), ...clk(370) }));
  const g = look(S, NFL({ ...ball('a', 2, 4, 35), ...clk(320) }));
  T('§4 KC\'s ball at its own 40 6½ minutes of clock after KC\'s drive began at its 25, unseen between: no "yards since the KC 25"', () => { const w = strip(S.fdTotHtml(g, 'nfl')); return [/KC's drive at the DEN 35/.test(w) && !/since the KC 25/.test(w), w]; });
  // the tab in the background between two looks with the clock running (Real's /light not read there): the drive starts again
  const doc = { hidden: false };
  const S2 = mk(NFL({ ...ball('h', 4, 9, 60), ...clk(780) }), 'nfl', { doc });
  look(S2, S2.cur.game); look(S2, NFL({ ...ball('a', 1, 10, 75), ...clk(760) }));
  doc.hidden = true; look(S2, NFL({ ...ball('a', 1, 10, 75), ...clk(740) })); doc.hidden = false;
  look(S2, NFL({ ...ball('a', 1, 10, 60), ...clk(725) }));
  const g2 = look(S2, NFL({ ...ball('a', 2, 4, 35), ...clk(700) }));
  T('…the tab in the background with the clock running between two looks: the drive after it says no "since"', () => { const w = strip(S2.fdTotHtml(g2, 'nfl')); return [/KC's drive at the DEN 35/.test(w) && !/since the/.test(w), w]; });
  // seen throughout, with looks as often as the panel draws: "57 yards in 2:35 since the KC 25" as before
  const S3 = mk(NFL({ ...ball('h', 4, 9, 60), ...clk(520) }));
  look(S3, S3.cur.game); look(S3, NFL({ ...ball('a', 1, 10, 75), ...clk(480) })); look(S3, NFL({ ...ball('a', 1, 10, 75), ...clk(440) }));
  look(S3, NFL({ ...ball('a', 1, 10, 50), ...clk(400) })); look(S3, NFL({ ...ball('a', 1, 10, 50), ...clk(360) }));
  const g3 = look(S3, NFL({ ...ball('a', 2, 7, 18), ...clk(325) }));
  T('…a drive seen throughout: "57 yards in 2:35 since the KC 25" (as before) (guard)', () => { const w = strip(S3.fdTotHtml(g3, 'nfl')); return [/57 yards in 2:35 since the KC 25/.test(w), w]; });
}
// ─────────────── §5 how the points came (e5) ───────────────
{
  const g = NFL({ awayTeamScore: 24, homeTeamScore: 7 }), S = mk(g);
  S.cur.liveBox = [row(1, 31, 'Isiah', 'Pacheco', 'RB', { car: '12', ruyds: '60', rutd: '2', td: '2' }), row(2, 31, 'Travis', 'Kelce', 'TE', { rec: '5', reyds: '50', retd: '1', td: '1' }), row(3, 31, 'Harrison', 'Butker', 'K', { fg: '0/0', 'xp%': '100' }),
    row(4, 32, 'Javonte', 'Williams', 'RB', { car: '10', ruyds: '40', rutd: '1', td: '1' })];
  S.cur.liveTeamBox = [{ teamId: 31, statValues: sv({ yds: '300' }) }, { teamId: 32, statValues: sv({ yds: '250' }) }];
  S.cur.livePeriods = [{ name: '1st', awayTeamScore: 14, homeTeamScore: 7 }, { name: '2nd', awayTeamScore: 7, homeTeamScore: 0 }, { name: '3rd', awayTeamScore: null, homeTeamScore: null }];
  T('§5 KC 21 in Real\'s box (3 TD, its rows 21-7), a field goal Real\'s store pushed (24): nothing said — never "KC 3 TD" for 24', () => { const w = S.fdMakeTxt(g, 'nfl'); return [w === '', w]; });
  S.cur.livePeriods = [{ name: '1st', awayTeamScore: 14, homeTeamScore: 7 }, { name: '2nd', awayTeamScore: 10, homeTeamScore: 0 }, { name: '3rd', awayTeamScore: null, homeTeamScore: null }];
  S.cur.liveBox = S.cur.liveBox.map(b => (b.playerId === 3 ? row(3, 31, 'Harrison', 'Butker', 'K', { fg: '1/1', 'xp%': '100' }) : b));
  T('…the box with the field goal, its rows 24-7: "scored so far: KC 3 TD · 1 FG — DEN 1 TD" (guard)', () => { const w = strip(S.fdMakeTxt(g, 'nfl')); return [/^scored so far: KC 3 TD · 1 FG — DEN 1 TD$/.test(w), w]; });
  S.cur.livePeriods = [];
  T('…no period rows to say what score the box is of: nothing said', () => { const w = S.fdMakeTxt(g, 'nfl'); return [w === '', w]; });
}
// ─────────────── §6 no distance from Real (e6) ───────────────
{
  const g = NFL({ additionalInfo: { possessionTeamId: 31, down: 1, yardsToEndzone: 75 } }), S = mk(g);
  T('§6 the clock read\'s /light with no distanceToGo: "KC ball · 1st down at the KC 25" — never "& goal" at the KC 25', () => { const w = strip(S.fdLiveHtml(RF)); return [/^KC ball · 1st down at the KC 25$/.test(w), w]; });
  const g2 = NFL({ additionalInfo: { possessionTeamId: 31, down: 2, distanceToGo: null, yardsToEndzone: 30 } }), S2 = mk(g2);
  T('…2nd down at the DEN 30, distanceToGo null: "2nd down at the DEN 30"', () => { const w = strip(S2.fdLiveHtml(RF)); return [/KC ball · 2nd down at the DEN 30/.test(w), w]; });
  T('…its drive split priced with csDrive\'s own distance (no distance: its min(10, y)), not the yard line', () => {
    const b = S2.fdBall(g2), w = strip(S2.fdDriveTxt(g2, 'nfl')), ep = S2.csDrive(30, 2, undefined), ep0 = S2.csDrive(30, 2, 30);
    return [b && b.goal === false && b.togo == null && !near(ep, ep0, 1e-3) && /KC's drive at the DEN 30/.test(w), [b, w, ep, ep0]];
  });
  const g3 = NFL({ ...ball('a', 2, 6, 6) }), S3 = mk(g3);
  T('…a distance that reaches the end zone is still "& goal" (2nd & goal at the DEN 6); a 1st down inside the 10 with none: & goal (guard)', () => {
    const w = strip(S3.fdLiveHtml(RF)), S4 = mk(NFL({ additionalInfo: { possessionTeamId: 31, down: 1, yardsToEndzone: 4 } })), w4 = strip(S4.fdLiveHtml(RF));
    return [/2nd & goal at the DEN 6/.test(w) && /1st & goal at the DEN 4/.test(w4), [w, w4]];
  });
}
// ─────────────── §7 the drive's split on csDrive's own model (e7) ───────────────
{
  const g = NFL({ ...ball('a', 4, 8, 25) }), S = mk(g);
  T('§7 4th & 8 at the DEN 25: a touchdown ~0% · a field goal ~83% (csFgMake\'s make) · no points ~17% — the kick csDrive prices', () => {
    const w = strip(S.fdDriveTxt(g, 'nfl')), mk0 = Math.round(S.csFgMake(25) * 100), m = /a touchdown ~(\d+)% · a field goal ~(\d+)% · no points ~(\d+)%/.exec(w);
    return [m && +m[1] <= 2 && Math.abs(+m[2] - mk0) <= 1 && +m[1] + +m[2] + +m[3] === 100, [w, mk0]];
  });
  const g2 = NFL({ ...ball('a', 2, 7, 18) }), S2 = mk(g2);
  T('…2nd & 7 at the DEN 18: the split\'s points are csDrive\'s (7 × touchdown + 3 × field goal), adding to 100 (guard)', () => {
    const w = strip(S2.fdDriveTxt(g2, 'nfl')), m = /a touchdown ~(\d+)% · a field goal ~(\d+)% · no points ~(\d+)%/.exec(w), ep = S2.csDrive(18, 2, 7);
    return [m && +m[1] + +m[2] + +m[3] === 100 && Math.abs((7 * +m[1] + 3 * +m[2]) / 100 - ep) <= 0.08, [w, ep]];
  });
}
// ─────────────── §8 the kneel-out on the team numbers (e8) ───────────────
{
  const g = Q4(90, { ...ball('a', 1, 10, 70), awayTimeoutsLeft: 1, homeTimeoutsLeft: 0 }), S = mk(g);
  S.cur.liveBox = [row(7, 31, 'Pat', 'Mahomes', 'QB', { 'c/att': '22/30', pyds: '270', car: '2', ruyds: '8', rutd: '0' }), row(1, 31, 'Isiah', 'Pacheco', 'RB', { car: '12', ruyds: '60', rutd: '2', td: '2' }), row(2, 31, 'Travis', 'Kelce', 'TE', { rec: '5', reyds: '50', retd: '1', td: '1' }),
    row(4, 32, 'Javonte', 'Williams', 'RB', { car: '10', ruyds: '40', rutd: '1', td: '1' }), row(5, 32, 'Courtland', 'Sutton', 'WR', { rec: '6', reyds: '80', retd: '1', td: '1' })];
  S.cur.liveTeamBox = [{ teamId: 31, statValues: sv({ yds: '300' }) }, { teamId: 32, statValues: sv({ yds: '250' }) }];
  const t = RF.pred.team_picks[1], p0 = S.trackPick(t, false, RF, g, S.cur.liveBox, { noEn: true }), p1 = S.trackPick(t, false, RF, g, S.cur.liveBox);
  T('§8 KC can kneel it out at 1:30: "Total Touchdowns Over 5.5" with 5 scored cut as the points are (its rest × 3%), marked en', () => [p0 && p1 && p1.p < p0.p * 0.2 && p1.p < 0.03 && p1.en === true, [p0 && p0.p, p1 && p1.p, p1 && p1.en]]);
  const tp = RF.pred.team_picks[0], q1 = S.trackPick(tp, false, RF, g, S.cur.liveBox);
  T('…and the points line beside it is cut too (the two agree on screen) (guard)', () => [q1 && q1.p < 0.02, q1 && q1.p]);
  T('…the Projections tab\'s team row: what is to come of KC\'s touchdowns cut with the kneel (3% of it with DEN\'s 3 timeouts — no kneel-out)', () => {
    const gb = { ...g, homeTimeoutsLeft: 3 }, Sb = mk(gb); Object.assign(Sb.cur, { liveBox: S.cur.liveBox, liveTeamBox: S.cur.liveTeamBox });
    const lv = S.projLive(RF), r = lv && lv.team(RF.pred.team_stats[0]), lb = Sb.projLive(RF), rb = lb && lb.team(RF.pred.team_stats[0]);
    return [r && rb && rb.more > 0.05 && near(r.more, rb.more * 0.03, 1e-9), [r, rb]];
  });
}
// ─────────────── §9 the quarterback note at the final (e9) ───────────────
{
  const A = 11, H = 22, TT = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } };
  const P = (id, name, tid = A) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), position: 'QB', teamId: tid });
  const brow = (p, tid, o) => ({ playerId: p.id, teamId: tid, player: p, position: 'QB', statValues: sv(o) });
  const gf = { id: 1, sport: 'nfl', status: 'final', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 24, homeTeamScore: 17, awayTeamId: A, homeTeamId: H, awayTeam: TT[A], homeTeam: TT[H] };
  const S = mk(gf); Object.assign(S.cur, { key: 'nfl:1', liveBox: [brow(P(1, 'QB Allen'), A, { 'c/att': '22/30' }), brow(P(51, 'Lec One', H), H, { 'c/att': '20/31' }), brow(P(52, 'Lec Two', H), H, { 'c/att': '3/5' })] });
  const r = { sport: 'nfl', kind: 'pre', label: 'ATA @ LEC', names: { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] }, pred: { projected_points: { away: 20, home: 21 } },
    qb: [{ s: 'a', ri: '1', rn: 'QB Allen', st: 'Out', out: true, ai: '12', an: 'QB Backup', n: 2, w: 1, l: 1, pf: 16.5, pa: 20.5 }] };
  T('§9 the final, the reading not graded yet, the starter read out in Real\'s final box: no "is throwing tonight … may run low" — nothing', () => { const w = S.fdQbNote(r); return [w === '', strip(w)]; });
}
done();
