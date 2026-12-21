// 1.67.0 (e) — NFL and college football: the ball, the clock and the quarterback on screen. Made-up games shaped like Real's /light
// (additionalInfo: down, distanceToGo, yardsToEndzone, possessionTeamId; awayTimeoutsLeft / homeTimeoutsLeft) and boxes (statValues
// labels from captured NFL boxes: c/att, pyds, rutd, retd, td, fg; the team box's sfty):
//   §1 the ball still stands (fdLook / fdFresh): a score Real's store pushed since the ball was read ends csRealF's drive move
//   §2 the clock read's /light keeps its ball (fdBallIn)
//   §3 the LIVE line: the ball, the down, the yard line, the red zone; timeouts and the two-minute warning late in a half (fdLiveHtml)
//   §4 the clock-kill (fdKneel / fdKneelNow / fdKneelCut): "KC can kneel it out", what kneeling gives back — and liveBase's cut of both
//      rests and the props', the game on screen now only, never the drift trigger's price (noEn) or a reading's own moment (noNote)
//   §5 the Spread tile late: what the side behind needs (fdNeed / fdSpreadHtml)
//   §6 the Total tile: the drive's touchdown / field goal / no points split, a field goal's distance, the drive so far (fdDriveTxt)
//   §7 how the points came — touchdowns, field goals, safeties — only when they add up (fdMakeTxt)
//   §8 the quarterback: QUARTERBACK STARTS' tonight line kept for the reading (fdQbKeep → `qb`), said on it, and in play (fdQbNote)
//   §9 the rules: no request, no storage, nothing to Claude; the wiring
//   node tests/v167e_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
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

const NAMES = ['cur', 'view', 'settings', 'liveBase', 'trackPick', 'csLift', 'csDrive', 'csFgMake', 'csRealF', 'moreReadings',
  'fdLook', 'fdFresh', 'fdNow', 'fdBallIn', 'fdLiveHtml', 'fdKneel', 'fdKneelNow', 'fdKneelCut', 'fdKneelTxt', 'fdNeed', 'fdSpreadHtml', 'fdDriveTxt', 'fdMakeTxt', 'fdTotHtml', 'fdQbKeep', 'fdQbNote', 'fdMem', 'fdQbMem'];
const NOW = Date.now();
const TF = [{ id: 31, key: 'KC', name: 'Chiefs' }, { id: 32, key: 'DEN', name: 'Broncos' }];
const NFL = (more = {}) => ({ id: 601, sport: 'nfl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 7, homeTeamScore: 10, awayTeamId: 31, homeTeamId: 32, awayTeam: TF[0], homeTeam: TF[1], season: 2026, seasonType: 'regular', awayTimeoutsLeft: 3, homeTimeoutsLeft: 3, ...more });
const RF = { sport: 'nfl', at: NOW - 7200e3, label: 'KC @ DEN', names: { a: ['KC', 'Chiefs'], h: ['DEN', 'Broncos'] }, frac: 1, fracRaw: 1, kind: 'pre',
  pred: { projected_points: { away: 24, home: 21 }, team_picks: [{ market: 'Total Points', pick: 'Over 44.5', team: 'game', counts: 'score', confidence: 60 }],
    player_props: [{ player: 'Pat Mahomes', market: 'Passing Yards', pick: 'over', line: '280.5', projection: 300, range_low: 240, range_high: 350, confidence: 60 }] } };
const ball = (side, down, togo, yte) => ({ additionalInfo: { possessionTeamId: side === 'a' ? 31 : 32, down, distanceToGo: togo, yardsToEndzone: yte } });
const mk = (g, sport = 'nfl') => { const S = load(NAMES, {}); Object.assign(S.cur, { sport, key: `${sport}:${g.id}`, watch: { sport, id: g.id }, game: g, data: RF, preds: { pre: { ...RF, sport } }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [] }); S.view.open = true; return S; };
const look = (S, g) => { try { S.fdLook(g, 'nfl'); } catch { /* a build without it */ } };
const row = (pid, teamId, first, last, pos, o) => ({ teamId, playerId: pid, position: pos, player: { id: pid, firstName: first, lastName: last, displayName: `${first} ${last}`, teamId, position: pos }, statValues: sv(o) });

// ─────────────── §1 the ball still stands ───────────────
{
  const g = NFL(ball('a', 1, 4, 4)), S = mk(g);
  const L0 = (() => { try { return S.csLift(RF, g); } catch { return null; } })();
  T('§1 the ball read: Real says KC 1st & goal at the 4 — csRealF\'s move on KC\'s rest (as 1.66.0 d)', () => [L0 && L0.rows.some(r => r.src === 'real'), L0 && L0.rows]);
  // Real's store pushes the touchdown: the score and the clock, never the ball (pickGame keeps the old down) — the drive is over
  const g2 = { ...g, awayTeamScore: 13, timeRemainingMinutes: 7, timeRemainingSeconds: 52 }; S.cur.game = g2;
  T('…a touchdown Real\'s store pushed since (13-10, the down still the old 1st & goal): no drive move on KC\'s rest any more', () => { const L = S.csLift(RF, g2); return [!L || !L.rows.some(r => r.src === 'real'), L && L.rows]; });
  T('…and the ball is not said: fdNow null, the LIVE line has no ball row', () => [S.fdNow(g2, 'nfl') === null && !/KC ball/.test(strip(S.fdLiveHtml(RF))), strip(S.fdLiveHtml(RF))]);
  const g3 = { ...g2, ...ball('h', 1, 10, 75), timeRemainingMinutes: 7, timeRemainingSeconds: 45 }; S.cur.game = g3;
  T('…the next /light (DEN\'s ball at its own 25): the ball stands again — "DEN ball · 1st & 10 at the DEN 25"', () => [/DEN ball · 1st & 10 at the DEN 25/.test(strip(S.fdLiveHtml(RF))), strip(S.fdLiveHtml(RF))]);
  // the same ball through 90 s of running clock: not the ball now
  const g4 = { ...g3, timeRemainingMinutes: 6, timeRemainingSeconds: 10 }; S.cur.game = g4;
  T('…the same down and yard line through 95 s of running clock: stale (no ball row)', () => [!/DEN ball/.test(strip(S.fdLiveHtml(RF))), strip(S.fdLiveHtml(RF))]);
}
// ─────────────── §2 the clock read keeps its ball ───────────────
{
  const S = mk(NFL(ball('a', 1, 10, 75)));
  T('§2 fdBallIn: the clock read\'s answer (3rd & 2 at the DEN 41) put on the game on screen; a field it lacks is cleared, not kept', () => {
    const G = { ...S.cur.game, additionalInfo: { ...S.cur.game.additionalInfo, displayMinutes: 5, yardline: 25 } };
    S.fdBallIn(G, { id: 601, possessionTeamId: 31, additionalInfo: { possessionTeamId: 31, down: 3, distanceToGo: 2, yardsToEndzone: 41 } });
    const ai = G.additionalInfo; return [ai.down === 3 && ai.distanceToGo === 2 && ai.yardsToEndzone === 41 && ai.yardline === null && ai.displayMinutes === 5 && G.possessionTeamId === 31, ai];
  });
  T('…wired into the 9-second clock read (football only), after pickGame', () => [/cur\.game = (?:brkFix\()?\{ \.\.\.was, \.\.\.pk,[^\n]*\n\s*if \(CS_AVG_DRIVE\[watch\.sport\]\) \{ try \{ fdBallIn\(cur\.game, g\);/.test(SRC), 'source']);
}
// ─────────────── §3 the LIVE line ───────────────
{
  const S = mk(NFL(ball('a', 3, 4, 32)));
  T('§3 LIVE line: "KC ball · 3rd & 4 at the DEN 32"', () => [/^KC ball · 3rd & 4 at the DEN 32$/.test(strip(S.fdLiveHtml(RF))), strip(S.fdLiveHtml(RF))]);
  S.cur.game = NFL({ ...ball('h', 1, 10, 15), awayTeamScore: 7, homeTeamScore: 10 });
  T('…inside the 20: "DEN ball · 1st & 10 at the KC 15 · red zone"', () => [/DEN ball · 1st & 10 at the KC 15 · red zone/.test(strip(S.fdLiveHtml(RF))), strip(S.fdLiveHtml(RF))]);
  const S2 = mk(NFL({ ...ball('h', 2, 6, 6) }));
  T('…& goal when the distance reaches the end zone: "2nd & goal at the KC 6"', () => [/2nd & goal at the KC 6/.test(strip(S2.fdLiveHtml(RF))), strip(S2.fdLiveHtml(RF))]);
  const S3 = mk(NFL({ ...ball('a', 1, 10, 70), period: 4, periodName: '4th', timeRemainingMinutes: 4, timeRemainingSeconds: 30, awayTimeoutsLeft: 2, homeTimeoutsLeft: 1 }));
  T('…late in the 4th: "timeouts KC 2 · DEN 1 · the two-minute warning to come"', () => [/timeouts KC 2 · DEN 1 · the two-minute warning to come/.test(strip(S3.fdLiveHtml(RF))), strip(S3.fdLiveHtml(RF))]);
  const S4 = mk({ ...NFL({ ...ball('a', 1, 10, 70), period: 2, periodName: '2nd', timeRemainingMinutes: 1, timeRemainingSeconds: 40, awayTimeoutsLeft: 0, homeTimeoutsLeft: 3 }), sport: 'ncaaf' }, 'ncaaf');
  T('…college, 1:40 of the 2nd: the timeouts, no warning still to come; KC\'s ball at its own 30', () => [/KC ball · 1st & 10 at the KC 30/.test(strip(S4.fdLiveHtml({ ...RF, sport: 'ncaaf' }))) && /timeouts KC 0 · DEN 3$/.test(strip(S4.fdLiveHtml({ ...RF, sport: 'ncaaf' }))), strip(S4.fdLiveHtml({ ...RF, sport: 'ncaaf' }))]);
  const S5 = mk({ ...NFL({ period: 4, periodName: '4th', timeRemainingMinutes: 3, timeRemainingSeconds: 0 }), sport: 'ncaaf' }, 'ncaaf');
  T('…college\'s two-minute timeout (NCAA, 2024 on)', () => [/the two-minute timeout to come/.test(strip(S5.fdLiveHtml({ ...RF, sport: 'ncaaf' }))), strip(S5.fdLiveHtml({ ...RF, sport: 'ncaaf' }))]);
  T('…wired on the LIVE line before the moves\' rows (the chat\'s, the NHL\'s), Real\'s own (no .nolog)', () => [/\$\{fdLiveHtml\(\(cur\.preds && latestRec\(cur\.preds\)\) \|\| r\)\}\$\{csLiveHtml\(/.test(SRC) && !/class="nolog[^"]*fdw/.test(SRC), 'source']);
}
// ─────────────── §4 the clock-kill ───────────────
{
  T('§4 fdKneel: 1:40 left, 1st down, no timeouts → runs out', () => { const k = (() => { try { return mk(NFL()).fdKneel(100, 1, 0, 'nfl'); } catch { return null; } })(); return [k && k.ok, k]; });
  const S = mk(NFL());
  T('…2:30 left, 1st down, none: the two-minute warning stops it at 2:00 — 0:36 back', () => { const k = S.fdKneel(150, 1, 0, 'nfl'); return [k && !k.ok && k.back === 36, k]; });
  T('…2:00 left, 1st down, 3 timeouts: 1:52 back (each timeout stops it)', () => { const k = S.fdKneel(120, 1, 3, 'nfl'); return [k && !k.ok && k.back === 112, k]; });
  T('…0:45 left, 1st down, 1 timeout: runs out', () => { const k = S.fdKneel(45, 1, 1, 'nfl'); return [k && k.ok, k]; });
  // KC 24-20 with the ball, 1:30 left, DEN out of timeouts
  const g = NFL({ ...ball('a', 1, 10, 70), period: 4, periodName: '4th', timeRemainingMinutes: 1, timeRemainingSeconds: 30, awayTeamScore: 24, homeTeamScore: 20, awayTimeoutsLeft: 1, homeTimeoutsLeft: 0 }), S2 = mk(g);
  S2.cur.liveBox = [row(7, 31, 'Pat', 'Mahomes', 'QB', { 'c/att': '22/30', pyds: '270', car: '2', ruyds: '8' })];
  T('…the Total and Spread tiles: "KC can kneel it out — 1:30 left, DEN out of timeouts · the lines here are priced with it"', () => [/KC can kneel it out — 1:30 left, DEN out of timeouts · the lines here are priced with it/.test(strip(S2.fdTotHtml(g, 'nfl'))) && /KC can kneel it out/.test(strip(S2.fdSpreadHtml(g, 'nfl'))), [strip(S2.fdTotHtml(g, 'nfl')), strip(S2.fdSpreadHtml(g, 'nfl'))]]);
  const B0 = S2.liveBase(RF, g, { noEn: true }), B1 = S2.liveBase(RF, g, {});
  T('…liveBase: both rests cut to 3% (the game on screen now); the drift trigger\'s price (noEn) keeps them', () => [B0 && B1 && near(B1.ra, B0.ra * 0.03, 1e-9) && near(B1.rh, B0.rh * 0.03, 1e-9) && B1.cs && B1.cs.kn && !B0.cs, [B0 && [B0.ra, B0.rh], B1 && [B1.ra, B1.rh, B1.cs]]]);
  T('…never at a reading\'s own moment (noNote)', () => { const B = S2.liveBase(RF, g, { noNote: true }); return [B && near(B.ra, B0.ra, 1e-9), B && B.ra]; });
  const t = RF.pred.team_picks[0], p0 = S2.trackPick(t, false, RF, g, S2.cur.liveBox, { noEn: true }), p1 = S2.trackPick(t, false, RF, g, S2.cur.liveBox);
  T('…Over 44.5 at 44 with the kneel on: its chance down, the line marked `en` (the drift trigger prices it again without)', () => [p0 && p1 && p1.p < p0.p && p1.p < 0.1 && p1.en === true, [p0 && p0.p, p1 && p1.p, p1 && p1.en]]);
  const q0 = S2.trackPick(RF.pred.player_props[0], true, RF, g, S2.cur.liveBox, { noEn: true }), q1 = S2.trackPick(RF.pred.player_props[0], true, RF, g, S2.cur.liveBox);
  T('…a prop too: Mahomes\' passing yards Over 280.5 at 270 — his rest cut with the side\'s', () => [q0 && q1 && q1.p < q0.p && q1.p < 0.1, [q0 && q0.p, q1 && q1.p]]);
  const gw = { ...g, madeUp: true };
  T('…never a made-up game (Wait for the drop\'s): no cut', () => [S2.fdKneelCut(gw, 'nfl') === null, S2.fdKneelCut(gw, 'nfl')]);
  // DEN with 2 timeouts, 1:50 left: kneeling gives some back
  const h = NFL({ ...ball('a', 1, 10, 70), period: 4, periodName: '4th', timeRemainingMinutes: 1, timeRemainingSeconds: 50, awayTeamScore: 24, homeTeamScore: 20, homeTimeoutsLeft: 2 }), S3 = mk(h);
  T('…DEN with 2 timeouts, 1:50 left: "KC up 4 with the ball: kneeling from here gives DEN about 1:03 back (DEN with 2 timeouts) — KC needs a 1st down to run it out"; no cut', () => {
    const w = strip(S3.fdSpreadHtml(h, 'nfl')), B = S3.liveBase(RF, h, {}), Bn = S3.liveBase(RF, h, { noEn: true });
    return [/KC up 4 with the ball: kneeling from here gives DEN about 1:03 back \(DEN with 2 timeouts\) — KC needs a 1st down to run it out/.test(w) && B && !(B.cs && B.cs.kn) && (B.cs?.gx || near(B.ra, Bn.ra, 1e-9)), [w, B && B.ra, Bn && Bn.ra]]; // (1.70.5 football: the ball's worth, GRID_BALL, moves the rest by design — no kneel cut is the claim)
  });
  const f3 = NFL({ ...ball('a', 1, 10, 70), period: 4, periodName: '4th', timeRemainingMinutes: 3, timeRemainingSeconds: 10, awayTeamScore: 24, homeTeamScore: 20, homeTimeoutsLeft: 3 }), S5 = mk(f3);
  T('…3:10 left, DEN with 3 timeouts (kneeling would give 3:02 back): no kneel row — far from a kneel-out', () => { const w = (() => { try { return strip(S5.fdSpreadHtml(f3, 'nfl')); } catch { return 'x'; } })(); return [w !== 'x' && !/kneel/.test(w), w]; });
  // the down is the last /light's, the clock the store's: 40 s run since that ball was read — a down may be gone
  const S4 = mk(NFL({ ...ball('a', 3, 10, 70), period: 4, periodName: '4th', timeRemainingMinutes: 1, timeRemainingSeconds: 20, awayTeamScore: 24, homeTeamScore: 20, homeTimeoutsLeft: 0 }));
  look(S4, S4.cur.game); const gl = { ...S4.cur.game, timeRemainingMinutes: 0, timeRemainingSeconds: 40 }; S4.cur.game = gl;
  T('…3rd down read at 1:20, the clock now 0:40: priced from 1:20 with the snap at once (review: never a used down counted twice) — 0:37 back, no "can kneel it out"', () => { const k = S4.fdKneelNow(gl, 'nfl'); return [k && !k.ok && k.dn === 3 && k.back === 37, k]; });
}
// ─────────────── §5 the Spread tile late ───────────────
{
  const S = mk(NFL());
  T('§5 fdNeed: 2 → a field goal wins it · 3 → ties / a touchdown wins · 7 → the extra point ties · 8 → a 2-point try ties · 10 → two scores · 14 → two touchdowns · 20 → 3 scores', () => {
    const w = [2, 3, 7, 8, 10, 14, 20].map(m => S.fdNeed(m));
    return [w[0] === 'a field goal wins it' && w[1] === 'a field goal ties it, a touchdown wins it' && /extra point tie it/.test(w[2]) && w[3] === 'a touchdown and a 2-point try tie it' && /^two scores/.test(w[4]) && w[5] === 'two touchdowns' && w[6] === '3 scores', w];
  });
  const g = NFL({ ...ball('a', 2, 6, 40), period: 4, periodName: '4th', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 20, homeTeamScore: 24, awayTimeoutsLeft: 2 }), S2 = mk(g);
  T('…KC down 4, 5:00 left: "KC down 4 with 5:00 left: a touchdown wins it · KC has the ball, 2nd & 6 at the DEN 40 · KC 2 timeouts left"', () => [/KC down 4 with 5:00 left: a touchdown wins it · KC has the ball, 2nd & 6 at the DEN 40 · KC 2 timeouts left/.test(strip(S2.fdSpreadHtml(g, 'nfl'))), strip(S2.fdSpreadHtml(g, 'nfl'))]);
  const g2 = NFL({ ...ball('a', 2, 6, 40), period: 4, periodName: '4th', timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 20, homeTeamScore: 24 });
  T('…not before the last 8 minutes, nor in the 3rd', () => [S2.fdSpreadHtml(g2, 'nfl') === '' && S2.fdSpreadHtml(NFL({ period: 3, timeRemainingMinutes: 2 }), 'nfl') === '', S2.fdSpreadHtml(g2, 'nfl')]);
  T('…wired into the Spread tile beside the cover watch', () => [/const fdS = CS_AVG_DRIVE\[sp\] \? fdSpreadHtml\(g, sp\) : ''/.test(SRC) && /\$\{cw\}\$\{fdS\}`\)/.test(SRC) /* (1.70.10 (b): the lines first under the head, the rows after them by ladPart — was ${cw}${fdS}${body}) */, 'source']);
}
// ─────────────── §6 the drive on ───────────────
{
  const g = NFL({ ...ball('a', 2, 7, 18) }), S = mk(g);
  T('§6 Total tile: "KC\'s drive at the DEN 18: a touchdown ~X% · a field goal ~Y% · no points ~Z% · a field goal from here: 35 yards" — by csDrive\'s own points, adding to 100', () => {
    const w = strip(S.fdTotHtml(g, 'nfl')), m = /KC's drive at the DEN 18: a touchdown ~(\d+)% · a field goal ~(\d+)% · no points ~(\d+)% · a field goal from here: 35 yards/.exec(w);
    const ep = S.csDrive(18, 2, 7), e1 = S.csDrive(18, 1), mk0 = S.csFgMake(18), f3 = 3 * mk0, pc = (ep - f3) / (e1 - f3), am = 3 * 0.75 * mk0, td = pc * (e1 - am) / (7 - am); // (review: csDrive's own model — its chance to move the chains to the 1st down's split, the rest the kick)
    return [m && +m[1] + +m[2] + +m[3] === 100 && +m[1] === Math.round(td * 100), [w, td]];
  });
  // the drive seen from its start: DEN punts, KC 1st & 10 at its own 25 at 8:00, then 2nd & 7 at the DEN 18 at 4:55
  const S2 = mk(NFL({ ...ball('h', 4, 9, 60), timeRemainingMinutes: 8, timeRemainingSeconds: 40 }));
  look(S2, S2.cur.game);
  S2.cur.game = NFL({ ...ball('a', 1, 10, 75), timeRemainingMinutes: 8, timeRemainingSeconds: 0 }); look(S2, S2.cur.game);
  S2.cur.game = NFL({ ...ball('a', 1, 10, 50), timeRemainingMinutes: 6, timeRemainingSeconds: 40 }); look(S2, S2.cur.game);
  const g3 = NFL({ ...ball('a', 2, 7, 18), timeRemainingMinutes: 5, timeRemainingSeconds: 25 }); S2.cur.game = g3;
  T('…the drive so far, seen from its start: "57 yards in 2:35 since the KC 25"', () => [/57 yards in 2:35 since the KC 25/.test(strip(S2.fdTotHtml(g3, 'nfl'))), strip(S2.fdTotHtml(g3, 'nfl'))]);
  T('…a drive first seen in its middle says nothing of where it began', () => [!/since the/.test(strip(S.fdTotHtml(g, 'nfl'))), strip(S.fdTotHtml(g, 'nfl'))]);
  T('…wired into the Total tile', () => [/if \(CS_AVG_DRIVE\[sp\]\) drop = `\$\{fdTotHtml\(g, sp\)\}\$\{drop\}`;/.test(SRC), 'source']);
}
// ─────────────── §7 how the points came ───────────────
{
  const g = NFL({ awayTeamScore: 20, homeTeamScore: 12 }), S = mk(g);
  S.cur.liveBox = [row(1, 31, 'Isiah', 'Pacheco', 'RB', { car: '12', ruyds: '60', rutd: '1', td: '1' }), row(2, 31, 'Travis', 'Kelce', 'TE', { rec: '5', reyds: '50', retd: '1', td: '1' }), row(3, 31, 'Harrison', 'Butker', 'K', { fg: '2/3', 'xp%': '100' }),
    row(4, 32, 'Javonte', 'Williams', 'RB', { car: '10', ruyds: '40', rutd: '1', td: '1' }), row(5, 32, 'Wil', 'Lutz', 'K', { fg: '1/1' })];
  S.cur.liveTeamBox = [{ teamId: 31, statValues: sv({ yds: '300' }) }, { teamId: 32, statValues: sv({ yds: '250', sfty: '1' }) }];
  S.cur.livePeriods = [{ name: '1st', awayTeamScore: 7, homeTeamScore: 5 }, { name: '2nd', awayTeamScore: 13, homeTeamScore: 7 }, { name: '3rd', awayTeamScore: null, homeTeamScore: null }]; // (review: the box's own score, its period rows — the score now)
  T('§7 "scored so far: KC 2 TD · 2 FG — DEN 1 TD · 1 FG · 1 safety" (20 = 12 + 6 + 2 tries; 12 = 6 + 3 + 2 + 1 try)', () => [/scored so far: KC 2 TD · 2 FG — DEN 1 TD · 1 FG · 1 safety/.test(strip(S.fdMakeTxt(g, 'nfl'))), strip(S.fdMakeTxt(g, 'nfl'))]);
  const g2 = { ...g, homeTeamScore: 19 }; S.cur.game = g2;
  T('…a box behind the score (DEN 19, its box 11 + 1 try at most): nothing said', () => [S.fdMakeTxt(g2, 'nfl') === '', S.fdMakeTxt(g2, 'nfl')]);
}
// ─────────────── §8 the quarterback ───────────────
{
  const A = 11, H = 22, NW = new Date('2026-12-02T23:30:00Z'), TT = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } };
  const tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t), days = n => new Date(+NW - n * 864e5).toISOString();
  const P = (id, name, position, tid = A) => ({ id, displayName: name, firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), position, teamId: tid });
  const brow = (p, tid, o) => ({ playerId: p.id, teamId: tid, player: p, position: p.position, started: null, statValues: sv(o) });
  const mkGame = (id, tid, o) => { const opp = 900 + id, us = o.us ?? 24, them = o.them ?? 20;
    return { meta: { id, sport: 'nfl', season: 2026, status: 'final', isClosed: true, dateTime: days(o.ago ?? 7), homeTeamId: opp, awayTeamId: tid, homeTeamScore: them, awayTeamScore: us },
      full: { gameBoxScore: { teamBoxScores: [{ teamId: tid, statValues: sv({ yds: 330 }) }, { teamId: opp, statValues: sv({ yds: 300 }) }], periods: [] }, playerBoxScores: o.rows, metadata: {} } }; };
  const mkD = (games, players) => { const deep = {}, metas = []; for (const x of games) { deep[x.meta.id] = x.full; metas.push(x.meta); } const of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
    const game = { id: 1, sport: 'nfl', season: 2026, status: 'scheduled', dateTime: NW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TT[A], homeTeam: TT[H] };
    return { game, live: false, stats: null, teamIds: [A, H], deep, key: [], feeds: [], players: { players }, extra: { pastTalk: {} }, teamData: [{ team: TT[A] }, { games: of(A) }, TT[A], { team: TT[H] }, { games: of(H) }, TT[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [], polls: [] }; };
  const QA = P(1, 'QB Allen', 'QB'), QB2 = P(12, 'QB Backup', 'QB'), RB = P(2, 'RB One', 'RB');
  const res = [[27, 17], [27, 17], [17, 24], [27, 17], [27, 17], [17, 24], [27, 17], [27, 17], [20, 17], [13, 24]];
  const games = res.map(([us, them], k) => mkGame(300 + k, A, { ago: 7 * (k + 1), us, them, rows: [k < 8 ? brow(QA, A, { 'c/att': '22/33', pyds: 250, sack: 2, int: 1, car: 5, ruyds: 30 }) : brow(QB2, A, { 'c/att': '18/28', pyds: 170, sack: 3, int: 1, car: 2, ruyds: 6 }), brow(RB, A, { car: 20, ruyds: 80 })] }));
  const S = load(NAMES, {});
  const d = mkD(games, [{ ...QA, injuryStatus: 'Out' }, QB2]);
  try { S.moreReadings(d, [], { tk, when: NW, sport: 'nfl', solo: false, game: d.game }); } catch { /* checked below */ }
  T('§8 QUARTERBACK STARTS\' tonight line kept for the reading: ATA, QB Allen Out, QB Backup\'s 2 starts (1-1, 16.5–20.5)', () => { const x = (d.fbQb || [])[0]; return [x && x.s === 'a' && x.rn === 'QB Allen' && x.st === 'Out' && x.out && x.an === 'QB Backup' && x.n === 2 && x.w === 1 && x.l === 1 && x.pf === 16.5 && x.pa === 20.5, d.fbQb]; });
  T('…a briefing made again keeps one a side', () => { try { S.moreReadings(d, [], { tk, when: NW, sport: 'nfl', solo: false, game: d.game }); } catch { /* */ } return [Array.isArray(d.fbQb) && d.fbQb.length === 1, d.fbQb]; });
  const r = { sport: 'nfl', kind: 'pre', label: 'ATA @ LEC', names: { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] }, qb: d.fbQb || [], pred: { projected_points: { away: 20, home: 21 } } };
  T('…said on the reading: "At quarterback: ATA: QB Allen is Out — QB Backup\'s 2 starts in ATA\'s last games read are the reading\'s sample (1-1, 16.5–20.5 a game) — a small one."', () => [/At quarterback: ATA: QB Allen is Out — QB Backup's 2 starts in ATA's last games read are the reading's sample \(1-1, 16\.5–20\.5 a game\) — a small one\./.test(strip(S.fdQbNote(r))), strip(S.fdQbNote(r))]);
  const rq = { ...r, qb: [{ s: 'a', ri: '1', rn: 'QB Allen', st: 'Questionable', out: false, nx: 'QB Third', rel: 9 }] };
  T('…a Questionable starter with no other start: "is listed Questionable — if he sits, no start by QB Third in ATA\'s last games read (9 passes in relief) — his would be a first start"', () => [/ATA: QB Allen is listed Questionable — if he sits, no start by QB Third in ATA's last games read \(9 passes in relief\) — his would be a first start/.test(strip(S.fdQbNote(rq))), strip(S.fdQbNote(rq))]);
  // in play: the starter read out is throwing; the other side has used two quarterbacks
  const gl = { id: 1, sport: 'nfl', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: 10, homeTeamScore: 7, awayTeamId: A, homeTeamId: H, awayTeam: TT[A], homeTeam: TT[H] };
  Object.assign(S.cur, { sport: 'nfl', key: 'nfl:1', game: gl, liveBox: [brow(QA, A, { 'c/att': '12/18' }), brow(P(51, 'Lec One', 'QB', H), H, { 'c/att': '9/14' }), brow(P(52, 'Lec Two', 'QB', H), H, { 'c/att': '1/2' })], liveInjuries: [] });
  try { S.fdQbNote(r); } catch { /* a build without it */ }
  S.cur.liveBox = [brow(QA, A, { 'c/att': '12/18' }), brow(P(51, 'Lec One', 'QB', H), H, { 'c/att': '9/14' }), brow(P(52, 'Lec Two', 'QB', H), H, { 'c/att': '3/5' })];
  const w = (() => { try { return strip(S.fdQbNote(r)); } catch { return ''; } })();
  T('…in play: "QB Allen is throwing tonight (12/18) — the reading had him Out and took QB Backup\'s starts as ATA\'s sample: its ATA numbers may run low"', () => [/QB Allen is throwing tonight \(12\/18\) — the reading had him Out and took QB Backup's starts as ATA's sample: its ATA numbers may run low/.test(w), w]);
  T('…"LEC has used two quarterbacks: Lec One 9/14, Lec Two 3/5 — Lec Two threw last" (this tab\'s boxes)', () => [/LEC has used two quarterbacks: Lec One 9\/14, Lec Two 3\/5 — Lec Two threw last/.test(w), w]);
  T('…wired: saved on a pre-game reading (`qb`), drawn after the late news', () => [/out\.qb = data\.fbQb\.slice\(0, 2\)/.test(SRC) && /\$\{lnNote\(r\)\}\$\{fdQbNote\(r\)\}/.test(SRC), 'source']);
}
// ─────────────── §9 the rules ───────────────
{
  const i = SRC.indexOf('1.67.0 (e) — NFL and college football'), j = SRC.indexOf('/* --- the watcher on the panel --- */', i), blk = i >= 0 && j > i ? SRC.slice(i, j) : '';
  T('§9 the football block asks Real nothing, stores nothing, asks Claude nothing, sends nothing', () => [blk.length > 1000 && !/realGet|GM_setValue|\bgs\(|askClaude|claudeJson|fetch\(|GM_xmlhttpRequest|edgeSend|note\(|noteOnce\(/.test(blk), blk.length]);
  T('…every word it draws goes through esc() (no raw team key, name or status)', () => [blk.length > 1000 && !/\$\{(?:x\.rn|x\.an|x\.st|x\.nx|q\.name|K0)\}/.test(blk), 'source']);
}
done();
