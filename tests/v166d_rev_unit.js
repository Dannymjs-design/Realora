// 1.66.0 (d) — the review's findings on the live chat as a source for the live projection. Made-up comments and games only.
//   §1 one situation a side and group: two phrasings of one trip to the line (one drive, one power play, one base state) move it once
//   §2 the side: a fouler or a penalised player named never gives his side the trip; baseball only the side at bat
//   §3 a watched prop: the chat's cut in the tracker (csPlayer) is never moved again by 1.54's chat nudge for the same words
//   §4 the live-chance check (lcRows → livec:, the second learner) keeps the tracker's chance without the chat's move
//   §5 football from Real's data: no drive at a break, never the drive an in-game reading already saw, the distance to go read
//   §6 talk of the past, stat lines and questions are no situation of now
//   §7 graded on its own window: a score Real shows late still counts, a sweep long after can't tell — not graded; the first read
//   node tests/v166d_rev_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, FILE ? { file: FILE } : {});
const T = (what, fn) => { let ok = false, got; try { const r = fn(); ok = !!r[0]; got = r[1]; } catch (e) { got = `threw: ${String(e && e.message).slice(0, 160)}`; } check(what, ok, got); };
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const near = (u, v, e = 1e-6) => Number.isFinite(u) && Number.isFinite(v) && Math.abs(u - v) <= e;

const NAMES = ['~gridBall', 'cur', 'view', 'liveBase', 'trackPick', 'chatMerge', 'chatLive', 'watchNow', 'lcRows', '~csFeed', '~csLift', '~csSweep', '~csMem', '~csRealF', '~csDrive', '~csPlayer', '~csBallOf'];
/** a comment said `ago` seconds before now (negative: just now) */
const c = (t, who, ago) => ({ id: `c${who}-${ago}-${t.length}-${t.slice(0, 6)}`, plainText: t, createdAt: new Date(Date.now() - ago * 1000).toISOString(), user: { id: who } });
/** this tab has known the score for 10 minutes (a team situation is never opened from words said before the tab knew the score) */
const prime = (S, sport, gid) => { try { S.csFeed(sport, gid, []); const M = S.csMem && S.csMem.get(`${sport}:${gid}`); if (M) M.scAt = Date.now() - 600e3; } catch { /* a build without it */ } };
const feed = (S, raw, sport, gid) => { try { const m = S.chatMerge(`${sport}:${gid}`, [], raw); return S.csFeed(sport, gid, m.fresh); } catch { return null; } };
const lift = (S, rec, g) => { let v = null; try { v = S.csLift(rec, g); } catch { v = null; } return v ? { a: +v.da.toFixed(4), h: +v.dh.toFixed(4), k: v.rows.map(r => r.k).join(',') } : null; };
const openOf = (S, key) => [...(S.csMem?.get(key)?.open || [])];
const mkS = (cfg, store = {}) => { const S = load(NAMES, store); Object.assign(S.cur, { sport: cfg.sport, key: `${cfg.sport}:${cfg.g.id}`, watch: { sport: cfg.sport, id: cfg.g.id }, game: cfg.g, data: cfg.rec, preds: { [cfg.slot || 'pre']: cfg.rec }, liveBox: cfg.box || [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' }); S.view.open = true; if (cfg.prime !== false) prime(S, cfg.sport, cfg.g.id); return S; };

// ---- basketball: LAL @ BOS ----
const TB = [{ id: 11, key: 'LAL', name: 'Lakers' }, { id: 22, key: 'BOS', name: 'Celtics' }];
const NBA = (a, h, more = {}) => ({ id: 501, sport: 'nba', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0,
  awayTeamScore: a, homeTeamScore: h, awayTeamId: 11, homeTeamId: 22, awayTeam: TB[0], homeTeam: TB[1], season: 2026, seasonType: 'regular', dateTime: new Date(Date.now() - 5400e3).toISOString(), ...more });
const PLB = (pid, teamId, first, last, pts) => ({ teamId, playerId: pid, player: { id: pid, firstName: first, lastName: last, displayName: `${first} ${last}`, teamId }, started: 1, statValues: sv({ min: '25', pts: String(pts), pf: '2' }) });
const BOXB = () => [PLB(1, 22, 'Jayson', 'Tatum', 18), PLB(2, 22, 'Jaylen', 'Brown', 14), PLB(3, 11, 'LeBron', 'James', 20), PLB(4, 11, 'Austin', 'Reaves', 11)];
const TOT = { market: 'Total Points', pick: 'Over 220.5', team: 'game', counts: 'score', confidence: 62 };
const PROP = { player: 'Jayson Tatum', market: 'Points', pick: 'over', line: '27.5', projection: 29, range_low: 22, range_high: 36, confidence: 64 };
const RB = { sport: 'nba', at: Date.now() - 7200e3, label: 'LAL @ BOS', names: { a: ['LAL', 'Lakers'], h: ['BOS', 'Celtics'] }, frac: 1, fracRaw: 1,
  pred: { projected_points: { away: 110, home: 114 }, winner: { team: 'BOS', win_probability: 60 }, team_picks: [TOT], player_props: [PROP], player_projections: [{ player: 'Jayson Tatum', stats: { pts: 29 } }, { player: 'LeBron James', stats: { pts: 26 } }] } };
const mkB = (o = {}) => mkS({ sport: 'nba', g: o.g || NBA(70, 72), rec: RB, box: BOXB(), prime: o.prime }, o.store || {});
// ---- football: KC @ DEN ----
const TF = [{ id: 31, key: 'KC', name: 'Chiefs' }, { id: 32, key: 'DEN', name: 'Broncos' }];
const NFL = (ai, more = {}) => ({ id: 601, sport: 'nfl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 7, homeTeamScore: 10, awayTeamId: 31, homeTeamId: 32, awayTeam: TF[0], homeTeam: TF[1], season: 2026, seasonType: 'regular', additionalInfo: ai, ...more });
const RF = { sport: 'nfl', at: Date.now() - 7200e3, label: 'KC @ DEN', names: { a: ['KC', 'Chiefs'], h: ['DEN', 'Broncos'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 24, home: 21 }, team_picks: [], player_props: [] } };
const RFL = live => ({ ...RF, at: Date.now() - 60e3, frac: 0.6, fracRaw: 0.6, live: { away: 7, home: 10, period: '2nd', pnum: 2, clock: '6:00', ...live }, pred: { projected_points: { away: 27, home: 22 }, team_picks: [], player_props: [] } });
const mkF = (g, rec = RF) => mkS({ sport: 'nfl', g, rec, slot: rec.live ? 'live' : 'pre' });
// ---- hockey: NYR @ NJD ----
const TH = [{ id: 1, key: 'NYR', name: 'Rangers' }, { id: 2, key: 'NJD', name: 'Devils' }];
const NHL = () => ({ id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2, awayTeam: TH[0], homeTeam: TH[1], season: 2026, seasonType: 'regular' });
const RH = { sport: 'nhl', at: Date.now() - 7200e3, label: 'NYR @ NJD', names: { a: ['NYR', 'Rangers'], h: ['NJD', 'Devils'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 2.8, home: 3.2 }, team_picks: [], player_props: [], player_projections: [{ player: 'Jacob Trouba', stats: { sog: 1 } }, { player: 'Jack Hughes', stats: { sog: 3 } }] } };
const PLH = (pid, teamId, first, last) => ({ teamId, playerId: pid, player: { id: pid, firstName: first, lastName: last, displayName: `${first} ${last}`, teamId }, statValues: sv({ toi: '12:00', g: '0' }) });
const mkH = () => mkS({ sport: 'nhl', g: NHL(), rec: RH, box: [PLH(5, 1, 'Jacob', 'Trouba'), PLH(6, 2, 'Jack', 'Hughes')] });
// ---- soccer: ARS @ CHE ----
const TS = [{ id: 7, key: 'ARS', name: 'Arsenal' }, { id: 8, key: 'CHE', name: 'Chelsea' }];
const SOC = () => ({ id: 88, sport: 'soccer', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 60, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 7, homeTeamId: 8, awayTeam: TS[0], homeTeam: TS[1], season: 2026, seasonType: 'regular' });
const RS = { sport: 'soccer', at: Date.now() - 7200e3, label: 'ARS @ CHE', names: { a: ['ARS', 'Arsenal'], h: ['CHE', 'Chelsea'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 1.4, home: 1.2 }, team_picks: [], player_props: [] } };
const mkSo = () => mkS({ sport: 'soccer', g: SOC(), rec: RS });
// ---- baseball: NYY @ BOS ----
const TY = [{ id: 41, key: 'NYY', name: 'Yankees' }, { id: 42, key: 'BOS', name: 'Red Sox' }];
const MLB = pn => ({ id: 901, sport: 'mlb', status: 'inprogress', isClosed: false, period: 5, periodName: pn, awayTeamScore: 2, homeTeamScore: 2, awayTeamId: 41, homeTeamId: 42, awayTeam: TY[0], homeTeam: TY[1], season: 2026, seasonType: 'regular' });
const RY = { sport: 'mlb', at: Date.now() - 7200e3, label: 'NYY @ BOS', names: { a: ['NYY', 'Yankees'], h: ['BOS', 'Red Sox'] }, frac: 1, fracRaw: 1, pred: { projected_points: { away: 4.6, home: 4.2 }, team_picks: [], player_props: [] } };
const mkY = pn => mkS({ sport: 'mlb', g: MLB(pn), rec: RY });

// ─────────────── §1 one situation a side and group ───────────────
{
  const S = mkB(); feed(S, [c('and one BOS!', 'u1', 20), c('BOS and-1', 'u2', 16), c('BOS at the line', 'u3', 12), c('Celtics to the line', 'u4', 8)], 'nba', 501);
  const v = lift(S, RB, S.cur.game), o = openOf(S, 'nba:501').filter(s => s.team);
  T('§1 "and one" ×2 then "at the line" ×2 (one trip): one situation, the and-one\'s single free throw — BOS +0.375, never +1.125', () => [v && near(v.h, 0.375) && v.a === 0 && o.length === 1 && o[0].k === 'and1', [v, o.map(s => s.k)]]);
}
{
  const S = mkB(); feed(S, [c('BOS at the line', 'u1', 20), c('Celtics to the line', 'u2', 16), c('BOS shooting three', 'u3', 12), c('BOS 3 shot foul', 'u4', 8)], 'nba', 501);
  const v = lift(S, RB, S.cur.game), o = openOf(S, 'nba:501').filter(s => s.team);
  T('…"at the line" ×2 then "shooting three" ×2: it becomes the three — BOS +1.125 once (never +1.875)', () => [v && near(v.h, 1.125) && o.length === 1 && o[0].k === 'ft3', [v, o.map(s => s.k)]]);
}
{
  const S = mkF(NFL({})); feed(S, [c('KC in the red zone', 'u1', 40), c('chiefs inside the 20', 'u2', 35), c('KC 1st and goal', 'u3', 20), c('chiefs inside the 5', 'u4', 10)], 'nfl', 601);
  const v = lift(S, RF, S.cur.game), x = (S.csDrive(4, 1) - 2) * 0.5;
  T('…football: the red zone ×2 then 1st & goal ×2 (one drive) — KC moved once, by the 1st & goal (+1.64), never the two added', () => [v && near(v.a, x, 1e-3) && v.k === 'goal', [v, x]]);
}
{
  const S = mkH(); feed(S, [c('NYR on a 5 on 3', 'u1', 30), c('rangers two man advantage now', 'u2', 25), c('NYR power play', 'u3', 15), c('rangers on the power play', 'u4', 10)], 'nhl', 77);
  const v = lift(S, RH, S.cur.game);
  T('…hockey: a 5-on-3 ×2 and "power play" ×2 — NYR +0.175 once (never +0.25)', () => [v && near(v.a, 0.175) && v.k === 'p53', v]);
}
{
  const S = mkY('Top 5th'); feed(S, [c('NYY bases loaded', 'u1', 60), c('yankees bases juiced', 'u2', 50), c('NYY runner on 3rd', 'u3', 30), c('yankees man on third', 'u4', 20)], 'mlb', 901);
  const v = lift(S, RY, S.cur.game);
  T('…baseball: bases loaded ×2 and a runner on 3rd ×2 — NYY moved once (+0.625), never both (+0.95)', () => [v && near(v.a, 0.625) && v.k === 'bl', v]);
}
{
  const store = {}; const S = mkB({ store }); feed(S, [c('and one BOS!', 'u1', 20), c('BOS and-1', 'u2', 16), c('BOS at the line', 'u3', 12), c('Celtics to the line', 'u4', 8)], 'nba', 501);
  S.cur.game = NBA(70, 73); try { S.csSweep('nba', 501, S.cur.game); } catch { /* not in this build */ }
  T('…one trip, one grade: BOS scored — chatsit n 1, h 1 (never two)', () => [store.chatsit?.nba?.n === 1 && store.chatsit.nba.h === 1, store.chatsit]);
}
// ─────────────── §2 the side ───────────────
{
  const S = mkB(); feed(S, [c('shooting foul on Tatum', 'u1', 20), c('Tatum with the shooting foul', 'u2', 10)], 'nba', 501);
  const v = lift(S, RB, S.cur.game);
  T('§2 "shooting foul on Tatum" / "Tatum with the shooting foul" (BOS fouled — LAL shoots): BOS never moved', () => [!(v && v.h > 0), v]);
  const S2 = mkB({ g: NBA(70, 72, { possessionTeamId: 11 }) }); feed(S2, [c('Tatum with the shooting foul', 'u1', 20), c('LeBron fouled by Brown, two shots', 'u2', 10)], 'nba', 501);
  const v2 = lift(S2, RB, S2.cur.game);
  T('…a fouler named: no player gives the side — "Tatum with the shooting foul" and "two shots" go by Real\'s possession (LAL), never BOS', () => [!(v2 && v2.h > 0), v2]);
  const S3 = mkB(); feed(S3, [c('Tatum at the line', 'u1', 20), c('tatum fouled on the drive', 'u2', 10)], 'nba', 501);
  const v3 = lift(S3, RB, S3.cur.game);
  T('…the shooter named ("Tatum at the line", "fouled on the drive"): still BOS\'s', () => [v3 && near(v3.h, 0.75), v3]);
}
{
  const S = mkH(); feed(S, [c('Trouba to the box, power play', 'u1', 20), c('Trouba with a dumb penalty, 5 on 4 now', 'u2', 10)], 'nhl', 77);
  const v = lift(S, RH, S.cur.game);
  T('…hockey: "Trouba to the box, power play" (NYR penalised — NJD on the power play) never moves NYR', () => [!(v && v.a > 0), v]);
  const S2 = mkH(); feed(S2, [c('NJD power play', 'u1', 20), c('devils on the man advantage', 'u2', 10)], 'nhl', 77);
  const v2 = lift(S2, RH, S2.cur.game);
  T('…"NJD power play" ×2: NJD +0.075', () => [v2 && near(v2.h, 0.075) && v2.a === 0, v2]);
}
{
  const S = mkSo(); feed(S, [c('Penalty against Arsenal!', 'u1', 20), c('penalty given against arsenal', 'u2', 10)], 'soccer', 88);
  const v = lift(S, RS, S.cur.game);
  T('…soccer: "penalty against Arsenal" ×2 never moves Arsenal', () => [!(v && v.a > 0), v]);
  const S2 = mkSo(); feed(S2, [c('Penalty to Arsenal!', 'u1', 20), c('arsenal pk, pointed to the spot', 'u2', 10)], 'soccer', 88);
  const v2 = lift(S2, RS, S2.cur.game);
  T('…"penalty to Arsenal" ×2: Arsenal +0.38', () => [v2 && near(v2.a, 0.38), v2]);
}
{
  const S = mkY('Bot 5th'); feed(S, [c('NYY bases loaded', 'u1', 30), c('yankees bases juiced', 'u2', 20)], 'mlb', 901);
  const v = lift(S, RY, S.cur.game);
  T('…baseball, the bottom of the 5th (BOS at bat): "NYY bases loaded" never adds runs to NYY, in the field', () => [!(v && v.a > 0), v]);
  const S2 = mkY('Mid 5th'); feed(S2, [c('NYY bases loaded', 'u1', 30), c('yankees bases juiced', 'u2', 20)], 'mlb', 901);
  const v2 = lift(S2, RY, S2.cur.game);
  T('…between halves (Mid 5th): nothing', () => [!v2, v2]);
  const S3 = mkY('Bot 5th'); feed(S3, [c('Yankees had the bases loaded and came up empty', 'u1', 30), c('NYY bases loaded, nothing', 'u2', 20)], 'mlb', 901);
  const v3 = lift(S3, RY, S3.cur.game);
  T('…"had the bases loaded and came up empty": nothing', () => [!(v3 && v3.a > 0), v3]);
}
// ─────────────── §3 a watched prop ───────────────
{
  const S = mkB(); const g = S.cur.game, box = S.cur.liveBox, w = { isProp: true, row: PROP, at: RB.at };
  const raw = [c('Tatum to the locker room', 'u1', 30), c('tatum headed to the locker room, limping', 'u2', 10)];
  const before = S.watchNow(w, RB, g, box);
  const m = S.chatMerge('nba:501', [], raw); S.chatLive.set('nba:501', { at: Date.now(), list: m.list }); S.csFeed('nba', 501, m.fresh);
  const after = S.watchNow(w, RB, g, box);
  T('§3 a watched Over: "to the locker room" ×2 cuts his rest in the tracker — 1.54\'s chat nudge never moves it again for the same words (cz = raw)', () => [before && after && after.raw < before.raw && after.cz === after.raw && !after.chat, [before && [before.raw, before.cz], after && [after.raw, after.cz, after.chat && after.chat.z]]]);
}
// ─────────────── §4 the live-chance check ───────────────
{
  const S = mkB(); const g = S.cur.game;
  let r0, r1; try { r0 = S.lcRows(); } catch (e) { r0 = `threw ${e.message}`; }
  const p0 = S.trackPick(TOT, false, RB, g, S.cur.liveBox);
  feed(S, [c('BOS shooting three', 'u1', 20), c('BOS 3 shot foul', 'u2', 15)], 'nba', 501);
  const p1 = S.trackPick(TOT, false, RB, g, S.cur.liveBox);
  try { r1 = S.lcRows(); } catch (e) { r1 = `threw ${e.message}`; }
  T('§4 the chat moved the Over\'s chance on the card — the live-chance check (livec:, lcAdj, the second learner) keeps the tracker\'s own, as before it', () => [p0 && p1 && p1.p > p0.p + 0.005 && Array.isArray(r0) && r0.length > 0 && JSON.stringify(r0) === JSON.stringify(r1), [p0 && p0.p, p1 && p1.p, r0, r1]]);
}
// ─────────────── §5 football from Real's data ───────────────
// (1.70.5 football: the ball's worth by the whole field — GRID_BALL, measured offline — in place of csDrive less an average drive: the side
//  with the ball's own share, (t + m) / 2, at the yard line and the down; the old figures where the build has no GRID_BALL)
const gbX = (S, y, d, old) => { const gb = (() => { try { return S.gridBall; } catch { return null; } })(); if (typeof gb !== 'function') return old; const b = gb('nfl', y, d); return (b.t + b.m) / 2; };
{
  const S = mkF(NFL({ possessionTeamId: 31, down: 2, distanceToGo: 6, yardsToEndzone: 6 }, { timeRemainingMinutes: 0, timeRemainingSeconds: 0 }));
  T('§5 0:00 of the 2nd (halftime, Real\'s last down kept): no drive left — no move', () => { const v = lift(S, RF, S.cur.game); return [!v, v]; });
  const S4 = mkF(NFL({ possessionTeamId: 31, down: 2, distanceToGo: 6, yardsToEndzone: 6 }, { period: 4, timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 17 }));
  T('…0:00 of the 4th: none either', () => { const v = lift(S4, RF, S4.cur.game); return [!v, v]; });
}
{
  const ai = { possessionTeamId: 31, down: 1, distanceToGo: 4, yardsToEndzone: 4 };
  const S = mkF(NFL(ai), RFL({ ball: { s: 'a', y: 4, d: 1, t: 4, p: 2 } }));
  T('…an in-game reading made at this spot of this drive (its briefing gave Claude the ball): no second move', () => { const v = lift(S, S.cur.data, S.cur.game); return [!v, v]; });
  const S2 = mkF(NFL(ai), RFL({ ball: { s: 'a', y: 40, d: 1, t: 10, p: 2 } }));
  T('…made at the 40 of this drive: only what it gained since — the ball\'s worth at the 4 less its worth at the 40 (GRID_BALL, 1.70.5; 1.66\'s drive points 5.28 − 2.84 = +2.44 before), never the whole', () => { const v = lift(S2, S2.cur.data, S2.cur.game); return [v && near(v.a, gbX(S2, 4, 1, 5.28) - gbX(S2, 40, 1, 2.84), 1e-3), v]; });
  const S3 = mkF(NFL(ai), RFL({ ball: { s: 'h', y: 30, d: 3, t: 2, p: 2 } }));
  T('…made while DEN had the ball: a new drive — the whole +3.28', () => { const v = lift(S3, S3.cur.data, S3.cur.game); const gb = (() => { try { return S3.gridBall; } catch { return null; } })(), was = typeof gb === 'function' ? (b => (b.t - b.m) / 2)(gb('nfl', 30, 3)) : 0; return [v && near(v.a, gbX(S3, 4, 1, 3.28) - was, 1e-3), v]; }); // (1.70.5 football: the whole field has a worth — the reading's own, DEN's ball at its 30 on 3rd down, gave KC (t − m) / 2 of it; only the change since is added)
  const S5 = mkF(NFL(ai), RFL({}));
  T('…a reading saved with no ball (before 1.66), at this score within 5 minutes of play: it may have seen this drive — nothing', () => { const v = lift(S5, S5.cur.data, S5.cur.game); return [!v, v]; });
  const S6 = mkF(NFL(ai), RFL({ ball: 0 }));
  T('…a reading made when Real said no ball (a kick-off): a new drive — the whole move', () => { const v = lift(S6, S6.cur.data, S6.cur.game); return [v && near(v.a, gbX(S6, 4, 1, 3.28), 1e-3), v]; });
  T('…the reading keeps the ball as its briefing had it (rec.live.ball — Real\'s side, yards, down, distance, period)', () => { let b = null; try { b = S.csBallOf(NFL(ai)); } catch { b = null; } return [b && b.ball && b.ball.s === 'a' && b.ball.y === 4 && b.ball.d === 1 && b.ball.t === 4 && b.ball.p === 2 && /csBallOf\(now\)/.test(SRC), b]; });
}
{
  const x = (d, t) => { const S = mkF(NFL({ possessionTeamId: 31, down: d, distanceToGo: t, yardsToEndzone: 19 })); const v = lift(S, RF, S.cur.game); return v ? v.a : 0; };
  const a = x(3, 1), b = x(3, 15);
  // (1.70.5 football: GRID_BALL reads the yard line and the down only — the distance to go, fitted offline beside them, lowered no error out of
  //  fold: NFL margin MSE −0.06%, college +0.08% — so 3rd & 1 and 3rd & 15 at the 19 are worth the same; the old rule where there is no GRID_BALL)
  const grid = (() => { const S = mkF(NFL({})); try { return typeof S.gridBall === 'function'; } catch { return false; } })();
  T('…the distance to go is read: 3rd & 15 at the 19 well under 3rd & 1 there (1.70.5: by the down and the yard line alone)', () => [grid ? a > 0 && near(a, b, 1e-9) : a > 1 && b < 0.6 * a, [a, b]]);
}
// ─────────────── §6 the past, stat lines and questions ───────────────
for (const [what, mk, sp, gid, raw] of [
  ['made free throws ("made 2 free throws", "hits two free throws")', mkB, 'nba', 501, [c('Tatum made 2 free throws', 'u1', 20), c('BOS hits two free throws', 'u2', 10)]],
  ['a stat line ("8 for 10 at the line tonight")', mkB, 'nba', 501, [c('LAL is 8 for 10 at the line tonight', 'u1', 20), c('Lakers perfect at the line tonight', 'u2', 10)]],
  ['a question ("was that a penalty for Arsenal??") and a VAR check', mkSo, 'soccer', 88, [c('was that a penalty for Arsenal??', 'u1', 20), c('VAR checking a penalty for Arsenal', 'u2', 10)]],
  ['a penalty appeal waved away', mkSo, 'soccer', 88, [c('Arsenal penalty appeal waved away', 'u1', 20), c('Arsenal penalty shout ignored', 'u2', 10)]],
  ['talk of the power play tonight ("has been awful tonight", "is 0 for 4")', mkH, 'nhl', 77, [c('NYR power play has been awful tonight', 'u1', 20), c('rangers power play is 0 for 4', 'u2', 10)]],
]) {
  const S = mk(); feed(S, raw, sp, gid); const v = lift(S, S.cur.data, S.cur.game);
  T(`§6 ${what}: no situation of now`, () => [!v && !openOf(S, `${sp}:${gid}`).length, [v, openOf(S, `${sp}:${gid}`).map(s => s.k)]]);
}
// ─────────────── §7 graded on its own window ───────────────
{
  const store = {}; const S = mkB({ store }); feed(S, [c('BOS at the line', 'u1', 20), c('Celtics to the line', 'u2', 15)], 'nba', 501);
  for (const s of openOf(S, 'nba:501')) s.until = Date.now() - 5 * 60e3; // (its window ended 5 minutes ago: the tab away, another game on screen)
  S.cur.game = NBA(78, 84, { timeRemainingMinutes: 1 }); try { S.csSweep('nba', 501, S.cur.game); } catch { /* not in this build */ }
  T('§7 a window that ended long before the sweep looked again: never graded "came true" by baskets scored minutes later — not graded', () => [!store.chatsit, store.chatsit]);
}
{
  const store = {}; const S = mkB({ store }); feed(S, [c('BOS at the line', 'u1', 20), c('Celtics to the line', 'u2', 15)], 'nba', 501);
  for (const s of openOf(S, 'nba:501')) s.until = Date.now() - 5000; // (its 30 s ran out 5 s ago; Real's score not in yet)
  try { S.csSweep('nba', 501, S.cur.game); } catch { /* not in this build */ }
  const v = lift(S, RB, S.cur.game), n0 = store.chatsit?.nba?.n || 0;
  S.cur.game = NBA(70, 74); try { S.csSweep('nba', 501, S.cur.game); } catch { /* not in this build */ }
  T('…its time up and Real\'s score not in yet: off the price at once, graded only when Real shows BOS\'s free throws (inside the 20 s grace) — came true', () => [!v && n0 === 0 && store.chatsit?.nba?.n === 1 && store.chatsit.nba.h === 1, [v, n0, store.chatsit]]);
}
{
  const store = {}; const S = mkB({ store }); feed(S, [c('BOS at the line', 'u1', 20), c('Celtics to the line', 'u2', 15)], 'nba', 501);
  for (const s of openOf(S, 'nba:501')) s.until = Date.now() - 25e3;
  try { S.csSweep('nba', 501, S.cur.game); } catch { /* not in this build */ }
  T('…no score 25 s after its window (past the grace, the sweep on time): graded "didn\'t" (n 1, h 0)', () => [store.chatsit?.nba?.n === 1 && store.chatsit.nba.h === 0, store.chatsit]);
  const st2 = {}; const S2 = mkB({ store: st2 }); feed(S2, [c('BOS at the line', 'u1', 20), c('Celtics to the line', 'u2', 15)], 'nba', 501);
  for (const s of openOf(S2, 'nba:501')) s.until = Date.now() - 90e3;
  try { S2.csSweep('nba', 501, S2.cur.game); } catch { /* not in this build */ }
  T('…no score, but the sweep 90 s after its window (the tab away): when a score came can\'t be told — not graded', () => [!st2.chatsit, st2.chatsit]);
}
{
  const S = mkB({ g: NBA(70, 74), prime: false }); // (this tab's first read of the chat: BOS made both just before it)
  feed(S, [c('BOS at the line', 'u1', 25), c('Celtics shooting 2', 'u2', 20)], 'nba', 501);
  const v = lift(S, RB, S.cur.game);
  T('…the first read: words said before this tab knew the score are never opened (the free throws may be in it)', () => [!v && !openOf(S, 'nba:501').length, [v, openOf(S, 'nba:501').map(s => s.k)]]);
  feed(S, [c('BOS at the line again', 'u3', -1)], 'nba', 501);
  const v2 = lift(S, RB, S.cur.game);
  T('…a word said after it opens it, with the earlier one (2 people within 45 s)', () => [v2 && near(v2.h, 0.75), v2]);
}
// (integration of 1.66.0: the merge of (c) dropped the LIVE line's chat rows — the LIVE line draws csLiveHtml beside nhlLiveHtml)
{
  const line = SRC.split('\n').find(l => /const liveNow = g0 && isLive\(g0\)/.test(l)) || '';
  T('the LIVE line draws the chat\'s rows (csLiveHtml) beside the NHL\'s (integration)', () => [/\$\{csLiveHtml\([^}]*\}\$\{nhlLiveHtml\(/.test(line), line.length]);
}
done();
