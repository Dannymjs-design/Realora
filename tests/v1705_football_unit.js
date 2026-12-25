// 1.70.5 football — the script's own NFL and college football model (the user, Dec 19 2026: "Real deterministic NFL and CFB models
// (calibrated separately). Off/def points, yards per play and per drive, pace, home field. Live drive efficiency, leading-team clock burn
// vs trailing urgency, late variance." — "Stop calling NHL and Football scoring models 'missing' … Every sport needs a real, deterministic
// pre-game and live model running locally."). Two parts, each its own constant:
//   • gridModel / GRID_MODEL — each side's offence and defence from Real's schedules (the free look's read): the venue (h), college's
//     opponent tier from the schedule item's own `opponent.conference` (tO / tD), the newest games weighed most, last season regressed;
//     gridLive in play; mdlKeep / mdlNow ('f'), modelWeight (GRID_DOUBT), the free look (FL_SPORTS, flSlim's rows with `oc`).
//   • no scoring shape: a GRID_G was built and dropped (it priced Real's totals worse); the rest goes at the clock's pace.
//   • GRID_BALL / gridBall — the ball's worth anywhere on the field, through csRealF / csLift (both sides; a side's rest can fall).
// Made-up games in Real's shapes (no answer of Real's is kept here). Every check fails on 1.70.4 but 2a and 2b (no shape there either) (RP_FILE=<base>: a name the copy lacks
// makes its checks fail, never the file stop) but the "(guard)" ones, which hold on both.
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, FILE ? { file: FILE } : {});
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

const NAMES = ['cur', 'liveBase', 'trackPick', 'modelWeight', 'mdlKeep', 'mdlNow', 'FL_SPORTS', 'flSlim', 'gridModel', 'gridLive', 'gridBall', 'GRID_MODEL', '~GRID_G', 'GRID_BALL', 'hoopsG', 'csLift', 'HOOPS_G'];
const S = load(NAMES, { settings: { minConf: 60 } });

const AWY = { id: 11, key: 'KC', name: 'Chiefs', conference: 'AFC' }, HOM = { id: 12, key: 'DEN', name: 'Broncos', conference: 'AFC' };
const game0 = (sp = 'nfl', x = {}) => ({ id: 901, sport: sp, season: 2026, seasonType: 'regularseason', status: 'scheduled', awayTeamId: 11, homeTeamId: 12, awayTeam: AWY, homeTeam: HOM, awayTeamScore: 0, homeTeamScore: 0, period: 1, ...x });
/** Real's schedule rows as the free look keeps them: { s, sc (us-them), o, v ('vs' home / '@' away), oc (opponent's conference) } */
const row = (s, us, them, v = 'vs', oc = null) => ({ s, sc: `${us}-${them}`, o: us > them ? 'W' : us < them ? 'L' : 'T', v, oc });
const sched = (n, us, them, season = 2026, oc = null) => Array.from({ length: n }, (_, i) => row(season, us, them, i % 2 ? '@' : 'vs', oc));
const model = (sp, sa, sh, g = game0(sp)) => S.gridModel({ game: g, teamIds: [11, 12], flow: { sched: { 11: sa, 12: sh } }, teamFeeds: [null, null] }, sp);

// 1 — the pre-game model
T('1a gridModel: NFL, a strong side and a weak one, each side projected (both 3+ points, total near the league\'s)', () => {
  const m = model('nfl', [...sched(17, 24, 20, 2025), ...sched(8, 30, 17)], [...sched(17, 21, 22, 2025), ...sched(8, 17, 27)]);
  return [m && m.pre && m.pre.a > m.pre.h && m.pre.a > 3 && m.pre.h > 3 && m.pre.T > 35 && m.pre.T < 55 && m.pre.pw < 0.5, JSON.stringify(m && m.pre)];
});
T('1b gridModel: two equal sides — the home side ahead by the home edge (GRID_MODEL.nfl.h)', () => {
  const r = sched(10, 22, 22), m = model('nfl', r, r);
  return [m && Math.abs(m.pre.margin - S.GRID_MODEL.nfl.h) < 0.01 && m.pre.pw > 0.5, JSON.stringify(m && m.pre)];
});
T('1c gridModel: college — the same scores against FCS sides are worth less than against Power 4 sides (the opponent tier)', () => {
  const vsP4 = sched(8, 30, 20, 2026, 'SEC'), vsFcs = sched(8, 30, 20, 2026, 'CAA'), opp = sched(8, 28, 24, 2026, 'ACC');
  const g = game0('ncaaf', { awayTeam: { ...AWY, conference: 'SEC' }, homeTeam: { ...HOM, conference: 'Big 12' } });
  const a = model('ncaaf', vsP4, opp, g), b = model('ncaaf', vsFcs, opp, g);
  return [a && b && a.pre.a > b.pre.a + 2, `${a && a.pre.a} vs ${b && b.pre.a}`];
});
T('1d gridModel: no schedule rows → null (nothing guessed)', () => [model('nfl', [], []) === null, '']);
T('1e the NFL and college calibrated apart (GRID_MODEL has both, with their own league level and home edge)', () => {
  const M = S.GRID_MODEL; return [M && M.nfl && M.ncaaf && M.nfl.lg !== M.ncaaf.lg && M.nfl.h !== M.ncaaf.h, JSON.stringify(M)];
});
T('1f modelWeight: football starts Claude and the model even (0.5)', () => [Math.abs(S.modelWeight('nfl', false) - 0.5) < 1e-9 && Math.abs(S.modelWeight('ncaaf', true) - 0.5) < 1e-9, `${S.modelWeight('nfl', false)}`]);
T('1g mdlKeep keeps the model\'s rates (s: f) and mdlNow prices the game in play from them', () => {
  const m = model('nfl', sched(10, 24, 20), sched(10, 20, 24)), mk = S.mdlKeep(m, 'nfl');
  const g = game0('nfl', { status: 'inprogress', period: 3, timeRemainingMinutes: 15, timeRemainingSeconds: 0, awayTeamScore: 14, homeTeamScore: 10 });
  const v = S.mdlNow({ sport: 'nfl', mk }, g, 'nfl');
  return [mk && mk.s === 'f' && v && v.T > 24 && v.T < 24 + m.pre.T * 0.6, `${JSON.stringify(mk)} → ${JSON.stringify(v)}`];
});
T('1h the free look reads football (FL_SPORTS) and keeps each row\'s opponent conference (flSlim)', () => {
  const g = game0('ncaaf'), d = { game: g, flow: { sched: { 11: [{ s: 2026, sc: '30-20', o: 'W', v: 'vs', oc: 'SEC' }], 12: [{ s: 2025, sc: '20-21', o: 'L', v: '@', oc: 'CAA' }] } } };
  const x = S.flSlim(d, 'ncaaf'); return [S.FL_SPORTS.has('nfl') && S.FL_SPORTS.has('ncaaf') && x && x.sch[11][0][4] === 'SEC' && x.sch[12][0][4] === 'CAA', JSON.stringify(x && x.sch)];
});

// 2 — no scoring shape (the backfill HOLD: the NFL's shape priced the totals worse; college's priced Real's TUNE worse): football's rest
//     goes at the clock's own pace — no GRID_G, no hs
T('2a no GRID_G, and hoopsG has nothing for football (the NFL\'s and college\'s)', () => [!S.GRID_G && S.hoopsG('nfl', 120) == null && S.hoopsG('ncaaf', 120) == null, `${S.GRID_G && Object.keys(S.GRID_G)}`]);
const REC = (sp = 'nfl') => ({ sport: sp, at: Date.now() - 3600e3, kind: 'pre', names: { a: ['KC', 'Chiefs'], h: ['DEN', 'Broncos'] }, frac: 1, fracRaw: 1,
  pred: { projected_points: { away: 24, home: 21 }, winner: { team: 'KC', win_probability: 58 }, team_picks: [], player_props: [] } });
const live = (sp, per, m, s, a, h, ai = null) => game0(sp, { status: 'inprogress', isClosed: false, period: per, periodName: ['', '1st', '2nd', '3rd', '4th'][per], timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, ...(ai ? { additionalInfo: ai, possessionTeamId: ai.possessionTeamId } : {}) });
const onScreen = (g, rec) => { Object.assign(S.cur, { sport: g.sport, game: g, watch: { id: g.id, sport: g.sport }, preds: { pre: rec }, data: rec, liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: [], boxAt: 0, boxMom: null }); return g; };
T('2b liveBase: 5:00 left, level, no ball — each side\'s rest is its pre-game rate × the share of a game\'s points football\'s own clock has left (11.8 in 100 in the NFL, 9.2 in college; 8.3 by the minutes before it) × a level score\'s factor, no hs', () => {
  const out = [];
  for (const sp of ['nfl', 'ncaaf']) { const k = sp === 'nfl' ? 0.118 * 1.26 : 0.0915 * 1.33, rec = REC(sp), g = onScreen(live(sp, 4, 5, 0, 17, 17), rec), B = S.liveBase(rec, g, {}); out.push(B && { sp, ra: B.ra, rh: B.rh, hs: B.hs }); if (!(B && !B.hs && Math.abs(B.ra - 24 * k) < 0.05 && Math.abs(B.rh - 21 * k) < 0.05)) return [false, JSON.stringify(out)]; }
  return [true, JSON.stringify(out)];
});

// 3 — the ball's worth
T('3a gridBall: 1st & goal at the 2 is worth 4+ points of margin to the side with the ball; 3rd down less than 1st', () => {
  const a = S.gridBall('nfl', 2, 1), b = S.gridBall('nfl', 2, 3); return [a && a.m > 4 && b.m < a.m, JSON.stringify([a, b])];
});
T('3b csLift: KC with 1st & 10 at midfield — both sides\' rests move (the other side\'s may fall), no cap', () => {
  const rec = REC(), g = onScreen(live('nfl', 2, 8, 0, 7, 7, { possessionTeamId: 11, down: 1, distanceToGo: 10, yardsToEndzone: 50 }), rec);
  const c = S.csLift(rec, g), B = S.gridBall('nfl', 50, 1);
  return [c && Math.abs(c.da - (B.t + B.m) / 2) < 1e-9 && Math.abs(c.dh - (B.t - B.m) / 2) < 1e-9 && c.dh < 0, JSON.stringify(c && { da: c.da, dh: c.dh })];
});
T('3c the ball moves the win chance toward the side with it outside the red zone too (trackPick, 1st & 10 at the 40, level, 2:30 of the 4th)', () => {
  const rec = REC(), win = { market: 'Moneyline', pick: 'DEN', team: 'DEN', counts: 'score', confidence: 50, reason: '' };
  const g0 = onScreen(live('nfl', 4, 2, 30, 20, 20), rec), p0 = S.trackPick(win, false, rec, g0, [], {}).p;
  const g1 = onScreen(live('nfl', 4, 2, 30, 20, 20, { possessionTeamId: 12, down: 1, distanceToGo: 10, yardsToEndzone: 40 }), rec), p1 = S.trackPick(win, false, rec, g1, [], {}).p;
  return [p1 > p0 + 0.03, `${p0} → ${p1}`];
});
T('3d the ball fades out over the half\'s last minute (0:20 of the 2nd: a third of it)', () => {
  const rec = REC(), g = onScreen(live('nfl', 2, 0, 20, 7, 7, { possessionTeamId: 11, down: 1, distanceToGo: 10, yardsToEndzone: 50 }), rec), c = S.csLift(rec, g), B = S.gridBall('nfl', 50, 1);
  return [c && Math.abs(c.da - ((B.t + B.m) / 2) / 3) < 1e-9, JSON.stringify(c && c.da)];
});

// 4 — guards: other sports untouched, nothing read, nothing sent
T('4a (guard) basketball\'s shape table is basketball\'s alone (no football key in HOOPS_G)', () => [!S.HOOPS_G || (!S.HOOPS_G.nfl && !S.HOOPS_G.ncaaf), '']);
T('4b the football block reads and sends nothing (no realGet, bgGet, fetch, GM_*, askClaude, edgeSend, note)', () => {
  const i = SRC.indexOf('/* (1.70.5 football) — the script\'s own football scoring model'), j = SRC.indexOf('/* 1.65.0 (d) — the script\'s own model between readings');
  const k = SRC.indexOf('/** (1.70.5 football) The ball\'s worth anywhere on the field'), l = SRC.indexOf('/** Points a football side scores on a drive', k);
  const m = SRC.indexOf('/** (1.70.5 football) csRealF\'s move by the ball\'s worth'), n = SRC.indexOf('/** Football\'s ball at a reading\'s moment', m);
  if (!(i > 0 && j > i && k > 0 && l > k && m > 0 && n > m)) return [false, 'blocks not found'];
  const t = (SRC.slice(i, j) + SRC.slice(k, l) + SRC.slice(m, n)).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
  return [!/realGet|bgGet|fetch\(|GM_\w+\(|askClaude|claudeJson|edgeSend|\bnote\(|noteOnce\(|gs\(/.test(t), ''];
});
T('4c no new briefing text: brief()\'s football model line sets d.model quiet, with no section of its own', () => {
  const i = SRC.indexOf('// (1.70.5 football) the script\'s own football model'); if (i < 0) return [false, 'not found'];
  const blk = SRC.slice(i, SRC.indexOf('\n', SRC.indexOf('d.model', i) + 1) + 400);
  return [/quiet: true/.test(blk) && !/out\.push\(|L\.push\(|# [A-Z]/.test(blk.slice(0, blk.indexOf('quiet: true'))), ''];
});
done();
