// 1.65.0 (e) — NHL: the power play and the empty net in the live price (the NYR @ NJD watch of Dec 15: Real said "5 on 4, 2:00
// remaining" and the Total tile's next goal never moved; "Empty Net Goal Scored" sat "not priced live yet" with NJD up 1 late in the 3rd).
//   • Real's notice read (nhlNote / nhlSee / nhlAt): the side on the power play, its strength and time; Real's own "Empty Net"
//   • the power play in the live price (ppLift, ppWr, ppNext): its side at its power-play rate, the other short-handed, this period only
//   • the pull walked over the margin (nhlWalk): from 10:00 left in a one- or two-goal game, or at once with Real's "Empty Net"
//   • the empty-net question priced in play, a side's settled from the box, a final's "none" only from a box that holds every goal
//   • the LIVE line's and the Total tile's words, the drop's due minute with a power play, `ppr` kept with the reading
// Made-up fixtures (the notice's words as Real writes them — no answer of Real's is kept here). Checks marked "(guard)" pass on 1.64.5 too.
//   node tests/v165e_unit.js            (RP_FILE=<another copy of the script> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\s+${n}\\s*\\(|(?:const|let|var)\\s+${n}\\s*=|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
/** one check: fn → [ok, got]; a throw (a function 1.64.5 doesn't have) is a failed check, never a stopped test */
const T = (what, fn) => { let ok = false, got; try { const r = fn(); ok = !!r[0]; got = r[1]; } catch (e) { got = `threw: ${String(e && e.message).slice(0, 160)}`; } check(what, ok, got); };
const tryF = f => { try { return f(); } catch { return null; } };
const strip = h => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const near = (u, v, e = 1e-9) => Number.isFinite(u) && Number.isFinite(v) && Math.abs(u - v) <= e;
const pct = r => (r && Number.isFinite(r.p) ? Math.round(r.p * 1000) / 10 : null);

const TEAMS = [{ id: 1, key: 'NYR', name: 'Rangers', avatar: 'a1b2c3d4e5' }, { id: 2, key: 'NJD', name: 'Devils', avatar: 'f6e5d4c3b2' }];
const G = (a, h, period, periodName, min, sec, more = {}) => ({ id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period, periodName, timeRemainingMinutes: min, timeRemainingSeconds: sec,
  awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: TEAMS[0], homeTeam: TEAMS[1], season: 2026, seasonType: 'regular', ...more });
const note = (display, context = null, av = null) => ({ context, additionalInfo: { ephemeralInfo: { display, ...(av ? { avatarSource: `assets/teams/default/small/${av}.webp` } : {}) } } });
const PARTS = [{ period: 'P1', away: 0.9, home: 1.0 }, { period: 'P2', away: 1.0, home: 1.1 }, { period: 'P3', away: 0.9, home: 1.1 }];
const REC = (o = {}) => ({ sport: 'nhl', at: Date.now() - 3600e3, label: 'NYR @ NJD', names: { a: ['NYR', 'Rangers'], h: ['NJD', 'Devils'] }, frac: 1, fracRaw: 1,
  pred: { projected_points: { away: 2.8, home: 3.2 }, period_points: PARTS, winner: { team: 'NJD', win_probability: 55 }, team_picks: [], player_props: [] }, ...o });
const tp = (market, pick, team, counts = 'score') => ({ market, pick, team, counts, confidence: 60, reason: 'r' });
const rows = list => list.map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
const NAMES = ['trackPick', 'trackPick0', 'liveBase', 'projLive', 'cur', 'stopSee', 'pickGame', 'pageAgent', 'nhlNote', 'nhlSee', 'nhlAt', 'nhlWalk', 'ppRates', 'nhlLiveHtml', 'nhlTileHtml',
  'scalpPlan', 'ladTot', 'stateReadings', 'fracLeftRaw', 'nhlQuiet', 'PP_CONV', 'PP_LEN', 'PP_N', 'SH_RATE', 'ENW_FROM', 'ENW_RAMP', 'ENW_SAY', 'EN_RATE', 'X_RATE', '~nhlSeen', '~NHL_ST_C'];
const mk = (store = {}) => { const S = load(NAMES, store); Object.assign(S.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 77 }, key: 'nhl:77' }); return S; };
const set = (S, g, per = []) => { Object.assign(S.cur, { game: g, livePeriods: rows(per), liveBox: [], liveTeamBox: [], boxAt: Date.now(), finalBox: null }); return g; };
/** Real's game seen with its notice (as the live check's read: stopSee(was, game, at, 'read')), and shown */
const see = (S, g, at = Date.now(), per = null) => { const was = S.cur.game || g; S.stopSee(was, g, at, 'read'); set(S, { ...g }, per || []); return S.cur.game; };
const P = (S, t, rec, g, o) => S.trackPick(t, false, rec, g, [], o);
const PER1 = [['1st', 1, 1]], PER2 = [['1st', 1, 1], ['2nd', 0, 0]];

// ─────────────────────────────── 1. Real's notice, read ───────────────────────────────
{
  const S = mk();
  const nt = (g, own = g) => S.nhlNote(own, g);
  T('"5 on 4, 2:00 remaining, TV timeout" with Real\'s context "NYR PP": NYR on a 5-on-4, 2:00 of it left', () => { const s = nt(G(1, 1, 2, '2nd', 10, 0, note('5 on 4, 2:00 remaining, TV timeout', 'NYR PP'))); return [s && s.pp && s.pp.side === 'a' && s.pp.n === '54' && s.pp.secs === 120 && !s.brk && s.sx === 1800, s]; });
  T('"5 on 4, :29 remaining" with no context: the side from the notice\'s avatar (NJD\'s)', () => { const s = nt(G(1, 1, 1, '1st', 4, 10, note('5 on 4, :29 remaining', null, TEAMS[1].avatar))); return [s && s.pp && s.pp.side === 'h' && s.pp.secs === 29, s && s.pp]; });
  T('"5 on 4, 1:38 remaining, Stoppage (offside)" — a stoppage after it still reads', () => { const s = nt(G(0, 0, 1, '1st', 12, 0, note('5 on 4, 1:38 remaining, Stoppage (offside)', 'NJD PP'))); return [s && s.pp && s.pp.side === 'h' && s.pp.secs === 98, s && s.pp]; });
  T('"5 on 3, 1:20 remaining" (context "NJD PP"): a 5-on-3', () => { const s = nt(G(1, 1, 2, '2nd', 8, 0, note('5 on 3, 1:20 remaining', 'NJD PP'))); return [s && s.pp && s.pp.n === '53' && s.pp.side === 'h' && s.pp.secs === 80, s && s.pp]; });
  T('the intermission\'s words — "16:02 remaining in intermission, NYR 5 on 4, 1:14 remaining": the power play read by its key, the game in a break', () => { const s = nt(G(1, 1, 2, '2nd Int', 0, 0, note('16:02 remaining in intermission, NYR 5 on 4, 1:14 remaining', 'NYR PP'))); return [s && s.brk === true && s.pp && s.pp.side === 'a' && s.pp.secs === 74, s]; });
  T('"4 on 4, :54 remaining" with a context still saying "NYR PP": no man advantage — nothing', () => { const s = nt(G(1, 1, 2, '2nd', 5, 0, note('4 on 4, :54 remaining', 'NYR PP'))); return [s && s.pp === null && s.en === null, s]; });
  T('"Empty Net" with context "NYR EN", NYR down 1: NYR\'s net is empty', () => { const s = nt(G(2, 3, 3, '3rd', 2, 8, note('Empty Net', 'NYR EN', TEAMS[0].avatar))); return [s && s.en === 'a', s]; });
  T('"Empty Net, Stoppage (icing)" with NYR down 3: still NYR\'s', () => { const s = nt(G(0, 3, 3, '3rd', 3, 26, note('Empty Net, Stoppage (icing)', 'NYR EN', TEAMS[0].avatar))); return [s && s.en === 'a', s]; });
  T('"Empty Net" naming the side that leads (a notice behind the score): nothing', () => { const s = nt(G(2, 3, 3, '3rd', 2, 8, note('Empty Net', 'NJD EN'))); return [s && s.en === null, s]; });
  T('"TV timeout (puck in netting)" and no notice: no power play, no empty net', () => { const a = nt(G(1, 1, 2, '2nd', 5, 0, note('TV timeout (puck in netting)', 'TV Timeout'))), b = nt(G(1, 1, 2, '2nd', 5, 0)); return [a && b && !a.pp && !a.en && !b.pp && !b.en, [a, b]]; });
  T('the store\'s push carries Real\'s context (pickGame), and the listener in the page sends it too', () => { const o = S.pickGame(G(1, 1, 2, '2nd', 10, 0, note('5 on 4, 2:00 remaining', 'NYR PP'))); const pa = Function.prototype.toString.call(S.pageAgent); return [o && o.context === 'NYR PP' && o.liveNote === '5 on 4, 2:00 remaining' && /'awayTimeoutsLeft', 'homeTimeoutsLeft', 'context'/.test(pa), o]; });
}

// ─────────────────────────────── 2. the game on screen's sightings ───────────────────────────────
{
  const S = mk(), rec = REC(), t0 = Date.now() - 90e3;
  set(S, G(1, 1, 2, '2nd', 10, 30), PER2);
  const g1 = see(S, G(1, 1, 2, '2nd', 10, 0, note('5 on 4, 2:00 remaining, TV timeout', 'NYR PP')), t0, PER2);
  T('the live check\'s read with the notice: the sighting kept for the game on screen (NYR, 2:00 at 10:00 of the 2nd)', () => [S.nhlSeen && S.nhlSeen.id === 77 && S.nhlSeen.pp && S.nhlSeen.pp.side === 'a' && S.nhlSeen.pp.secs === 120 && S.nhlSeen.pp.ax === 1800, S.nhlSeen]);
  // Real writing the same words a minute of play later: counted down from where they were first seen
  see(S, G(1, 1, 2, '2nd', 9, 0, note('5 on 4, 2:00 remaining, TV timeout', null)), t0 + 60e3, PER2);
  T('the same words a minute later (and no context in it): the same power play — its side kept, counted from 10:00, 1:00 of it left', () => { const x = S.nhlAt(S.cur.game, 1740, 1, 1); return [x && x.pp && x.pp.side === 'a' && near(x.pp.rem, 60, 1e-6), x]; });
  see(S, G(1, 1, 2, '2nd', 8, 50, note('5 on 4, :48 remaining', null)), t0 + 70e3, PER2);
  T('Real\'s own count down ("5 on 4, :48 remaining" at 8:50): taken as it says, the side carried over', () => { const x = S.nhlAt(S.cur.game, 1730, 1, 1); return [x && x.pp && x.pp.side === 'a' && near(x.pp.rem, 48, 1e-6), x]; });
  S.stopSee(S.cur.game, G(1, 1, 2, '2nd', 9, 30, note('5 on 4, 1:30 remaining', 'NYR PP')), t0 + 20e3, 'read');
  T('a read dated before the one kept (a live check asked earlier, answered later) changes nothing', () => [S.nhlSeen && S.nhlSeen.pp && S.nhlSeen.pp.secs === 48, S.nhlSeen && S.nhlSeen.pp]);
  see(S, G(1, 1, 2, '2nd', 8, 0, note('', null)), t0 + 80e3, PER2);
  T('the notice gone: no power play', () => { const x = S.nhlAt(S.cur.game, 1680, 1, 1); return [x && x.pp === null, x]; });
  const S2 = mk(); set(S2, G(1, 1, 2, '2nd', 10, 0), PER2);
  S2.stopSee(S2.cur.game, G(1, 1, 2, '2nd', 10, 0, note('5 on 4, 2:00 remaining', 'NYR PP')), Date.now(), 'store', S2.pickGame(G(1, 1, 2, '2nd', 10, 0, note('5 on 4, 2:00 remaining', 'NYR PP'))));
  T('(guard) the store\'s first look — what it held may be old — is never taken as the power play of now', () => [!S2.nhlSeen, S2.nhlSeen || null]);
  void g1; void rec;
}

// ─────────────────────────────── 3. the power play in the live price ───────────────────────────────
{
  const S = mk(), rec = REC();
  const g0 = set(S, G(1, 1, 2, '2nd', 10, 0), PER2);
  const picks = { over: tp('Total Goals', 'Over 5.5', 'game'), nyrTT: tp('NYR Team Total', 'Over 2.5', 'NYR'), njdTT: tp('NJD Team Total', 'Over 2.5', 'NJD'), ml: tp('Moneyline', 'NYR', 'NYR'), p2: tp('2nd Period Total Goals', 'Over 1.5', 'game'), p3: tp('3rd Period Total Goals', 'Over 1.5', 'game') };
  const before = Object.fromEntries(Object.entries(picks).map(([k, t]) => [k, P(S, t, rec, g0)])), B0 = S.liveBase(rec, g0);
  const pr0 = S.projLive(rec)?.part(PARTS[1]);
  const g = see(S, G(1, 1, 2, '2nd', 10, 0, note('5 on 4, 2:00 remaining, TV timeout', 'NYR PP')), Date.now(), PER2);
  const after = Object.fromEntries(Object.entries(picks).map(([k, t]) => [k, P(S, t, rec, g)])), B = S.liveBase(rec, g);
  T('NYR on the power play: the game\'s Over, NYR\'s team total and NYR\'s moneyline up, NJD\'s team total down — every one flagged en (the drift trigger prices it without)', () => [after.over.p > before.over.p && after.nyrTT.p > before.nyrTT.p + 0.02 && after.ml.p > before.ml.p + 0.02 && after.njdTT.p < before.njdTT.p && ['over', 'nyrTT', 'njdTT', 'ml'].every(k => after[k].en), Object.fromEntries(Object.keys(picks).map(k => [k, [pct(before[k]), pct(after[k])]]))]);
  const rP = -Math.log(1 - 0.2) / 120, eA = B0 && B0.ra / 1800, eH = B0 && B0.rh / 1800; // 10:00 of the 2nd and the 3rd: 1800 s of regulation left
  // (1.70.1 (n): the rest is the state walk's — the season's shape, the 3rd by the game's state — and its power play walked in it; ppD, what
  //  the power play adds as 1.65.0 (e) priced it — ppNext's and the windows' words —, is still from the reading's own rate by the clock:
  //  the reading's projection a second, 2.8 / 3600 and 3.2 / 3600 here)
  const pR = rec.pred.projected_points, wA = S.NHL_ST_C != null ? pR.away / 3600 : eA, wH = S.NHL_ST_C != null ? pR.home / 3600 : eH;
  T('NYR\'s 2:00 at the league\'s 20% over a minor (−ln 0.8 / 120 s a second), NJD at the short-handed 0.75 a 60 — what each adds to its rest exactly', () => [B && B.pp && B.pp.side === 'a' && near(B.pp.rem, 120, 1e-6) && near(B.ppD[0], (rP - wA) * 120, 1e-9) && near(B.ppD[1], (0.75 / 3600 - wH) * 120, 1e-9), B && { pp: B.pp, ppD: B.ppD }]);
  // (1.70.1 (n): the 3rd period's price moves by a hair — the power play's goals change the score the 3rd starts at, and the state walk
  //  prices the 3rd by it —, never by its minutes)
  T('the 2nd period\'s total takes the whole power play; the 3rd period\'s — not begun — is priced as without it (the power play is this period\'s; within half a point since 1.70.1 (n): its goals move the 3rd\'s state)', () => [after.p2.p > before.p2.p + 0.01 && Math.abs(after.p3.p - before.p3.p) < 0.005, [pct(before.p2), pct(after.p2), pct(before.p3), pct(after.p3)]]);
  // (1.70.1 (n)'s first build R2: noEn — the drift trigger's price — also leaves out the season's shape and the overtime maths, which flag a line en: its
  //  price with the notice is its own price before it, exactly)
  T('(guard) the drift trigger\'s price (noEn) is the price without the power play, exactly', () => { const a = P(S, picks.over, rec, g, { noEn: true }), b = P(S, picks.over, rec, g0, { noEn: true }); return [a && b && a.p === b.p && !a.en && !b.en, [pct(a), pct(b)]]; });
  // (1.70.1 (n), N2 of its re-review: the part being played is the state walk's own goals in it — liveBase's wE, the power play walked at
  //  its rate in place of the season's shape there, as the Final walks it —, so the parts add up to the Final; 1.65.0 (e)'s ppD — the
  //  power play against the reading's own rate by the clock — is the windows' and ppNext's words only, a hair off it)
  T('the Projections tab\'s 2nd period being played takes what the power play adds (as the Final does)', () => { const p0 = pr0; set(S, g, PER2); const p1 = S.projLive(rec)?.part(PARTS[1]);
    const wd = S.NHL_ST_C != null && B.wE && B0.wE ? [0, 1].map(i => B.wE(0, 2 / 3)[i] - B0.wE(0, 2 / 3)[i]) : B.ppD;
    return [p0 && p1 && p1.state === 'live' && wd[0] > 0.1 && near(p1.more[0] - p0.more[0], wd[0], 1e-9) && near(p1.more[1], Math.max(0, p0.more[1] + wd[1]), 1e-9) && near(wd[0], B.ppD[0], 0.03), [p0 && p0.more, p1 && p1.more, wd, B.ppD]]; });
  T('the side\'s own power play tonight (ppr — SPECIAL TEAMS MATCHUP\'s 30%) lifts it more than the league\'s 20%', () => { const B2 = S.liveBase({ ...rec, ppr: [0.3, 0.15] }, g); return [B2 && B2.ppD[0] > B.ppD[0] + 0.03, [B.ppD, B2 && B2.ppD]]; });
  // a 5-on-3 and its time capped at the period's end
  const S3 = mk(); set(S3, G(1, 1, 2, '2nd', 0, 40), PER2);
  const g3 = see(S3, G(1, 1, 2, '2nd', 0, 40, note('5 on 4, 2:00 remaining', 'NYR PP')), Date.now(), PER2), B3 = S3.liveBase(rec, g3);
  T('a power play called with 0:40 left in the 2nd: 40 seconds of it priced, never the 2:00 (never in a period other than the one Real says)', () => [B3 && B3.pp && near(B3.pp.rem, 40, 1e-6) && near(B3.ppD[0], (rP - (S3.NHL_ST_C != null ? rec.pred.projected_points.away / 3600 : (B3.ra - (B3.enD ? B3.enD[0] : 0) - B3.ppD[0]) / 1240)) * 40, 1e-9), B3 && { pp: B3.pp, ppD: B3.ppD }]); // (1.70.1 (n)'s first build R2: NYR's usual rate the rest before the power play — the season's shape on it, the walk's change after it) (1.70.1 (n): the reading's own rate by the clock, as above)
  const S4 = mk(); set(S4, G(1, 1, 2, '2nd', 10, 0), PER2);
  const g4 = see(S4, G(1, 1, 2, '2nd', 10, 0, note('5 on 3, 2:00 remaining', 'NYR PP')), Date.now(), PER2), B4 = S4.liveBase(rec, g4);
  T('a 5-on-3: three times a 5-on-4\'s rate (PP_N), NJD at the 0.4 a 60 of 3-on-5', () => [B4 && B4.pp && B4.pp.n === '53' && near(B4.pp.r[0], 3 * rP, 1e-12) && near(B4.pp.r[1], 0.4 / 3600, 1e-12), B4 && B4.pp]);
  // the next goal with a power play on — an in-game reading at 1-1
  const live = REC({ live: { away: 1, home: 1, period: '2nd', pnum: 2, clock: '12:00' }, frac: 0.5333, fracRaw: 0.5333 });
  const S5 = mk(); const g50 = set(S5, G(1, 1, 2, '2nd', 10, 0), PER2), n0 = P(S5, tp('Next Goal', 'NYR', 'NYR', 'other'), live, g50);
  const g5 = see(S5, G(1, 1, 2, '2nd', 10, 0, note('5 on 4, 2:00 remaining', 'NYR PP')), Date.now(), PER2), n1 = P(S5, tp('Next Goal', 'NYR', 'NYR', 'other'), live, g5);
  T('"Next Goal · NYR" with NYR on the power play: its 2:00 first, then the rest — well above the price without it', () => [n0 && n1 && Number.isFinite(n1.p) && n1.p > n0.p + 0.05 && n1.en, [pct(n0), pct(n1)]]);
  // guards: the power play priced only while it is this game's moment
  const later = { ...g, awayTeamScore: 2 }; set(S, later, PER2);
  T('(guard) a goal since the notice was seen (2-1 now, no new sighting): no power play — the score is not the sighting\'s', () => { const x = S.liveBase(rec, later); return [x && !x.pp, x && x.pp]; });
  const Sx = mk(); set(Sx, G(1, 1, 2, '2nd', 10, 0), PER2); Sx.stopSee(Sx.cur.game, G(1, 1, 2, '2nd', 10, 0, note('5 on 4, 2:00 remaining', 'NYR PP')), Date.now() - 200e3, 'read'); set(Sx, G(1, 1, 2, '2nd', 10, 0), PER2);
  T('(guard) a sighting older than 3 minutes: no power play', () => { const x = Sx.liveBase(rec, Sx.cur.game); return [x && !x.pp, x && x.pp]; });
  const So = mk(); set(So, G(3, 3, 4, 'OT', 3, 0), [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 1, 1]]); const go = see(So, G(3, 3, 4, 'OT', 3, 0, note('4 on 3, 1:30 remaining', 'NYR PP')), Date.now(), [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 1, 1]]);
  T('(guard) overtime keeps 1.64.5\'s pricing — no power play there', () => { const x = So.liveBase(rec, go); return [x && !x.pp && !x.en, x && [x.pp, x.en]]; });
  const Sb = mk(); set(Sb, G(1, 1, 2, '2nd Int', 0, 0), PER2); const gb = see(Sb, G(1, 1, 2, '2nd Int', 0, 0, note('12:42 remaining in intermission, NYR 5 on 4, 1:05 remaining', 'NYR PP')), Date.now(), PER2);
  T('(guard) at the intermission: no power play priced', () => { const x = Sb.liveBase(rec, gb); return [!x || !x.pp, x && x.pp]; });
  // another game (the second panel, the games list): its own notice as read with it
  const Sg = mk(); set(Sg, G(1, 1, 2, '2nd', 10, 0), PER2);
  const other = { ...G(1, 1, 2, '2nd', 10, 0, note('5 on 4, 2:00 remaining', 'NJD PP')), id: 88 };
  T('another game than the one on screen (the second panel, the list): priced by its own notice as read with it', () => { const x = Sg.liveBase(rec, other); return [x && x.pp && x.pp.side === 'h', x && x.pp]; });
  T('(guard) another sport: nothing of it (a basketball game with the same words)', () => { const Sn = load(['liveBase', 'cur']); Object.assign(Sn.cur, { sport: 'nba', watch: { sport: 'nba', id: 5 }, key: 'nba:5', game: null }); const nb = { id: 5, sport: 'nba', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48, awayTeamId: 1, homeTeamId: 2, ...note('5 on 4, 2:00 remaining', 'IND PP') }; const x = Sn.liveBase({ sport: 'nba', at: Date.now() - 3600e3, frac: 1, fracRaw: 1, pred: { projected_points: { away: 104, home: 109 } } }, nb); return [x && !x.pp && !x.en, x && [x.pp, x.en]]; });
}

// ─────────────────────────────── 4. the pull walked over the margin ───────────────────────────────
{
  const S = mk(), rec = REC();
  const at = (a, h, m, s, extra = {}) => set(S, G(a, h, 3, '3rd', m, s, extra), [['1st', 1, 1], ['2nd', 0, 1], ['3rd', a - 1, h - 2]]);
  const pl = (g, o) => P(S, tp('Puck Line', 'NJD -1.5', 'NJD'), rec, g, o);
  { const g = at(2, 3, 5, 0), B = S.liveBase(rec, g), a = pl(g), b = pl(g, { noEn: true });
    T('NJD up 1 with 5:00 left (1.29\'s pull began at 4:30): the pull still to come is in the price — NJD −1.5 above the price without it', () => [B && B.en && a && b && a.p > b.p + 0.05 && a.en, [pct(b), pct(a)]]); }
  { const g1 = at(2, 3, 9, 59), g2 = at(2, 3, 10, 1), B1 = S.liveBase(rec, g1), B2 = S.liveBase(rec, g2);
    T('the walk from 10:00 left: at 9:59 lifted (by a sliver — the ramp to 6:00)', () => [B1 && B1.en, B1 && B1.enD]);
    // (1.70.1 (n)'s first build: the walk now from the 3rd's start, eased in over the 2nd's last 4 minutes — 10:01 is walked; 24:01 left isn't)
    // (1.70.1 (n): the 3rd walked from its start, the pull's goals in the rest wherever it may come (enE) — but a line is en, priced again
    //  without the pull by the drift trigger, only in 1.29's window, from 10:00 left: at 10:01 walked, not en; in the 2nd, neither)
    const g3 = set(S, G(2, 3, 2, '2nd', 4, 1), [['1st', 1, 1], ['2nd', 1, 2]]), B3 = S.liveBase(rec, g3);
    T('(guard) at 10:01 the pull to come in the rest (the walk\'s goals into NYR\'s empty net), not en — 1.29\'s window is from 10:00 (1.70.1 (n); 1.70.1 (n)\'s first build: en) —, and with 24:01 left — the 2nd\'s 4:01 — neither', () => [B2 && !B2.en && B2.enE && B2.enE[1] > 0.01 && B3 && !B3.en && B3.enE && B3.enE[1] < B2.enE[1], [B2 && [B2.en, B2.enE], B3 && [B3.en, B3.enE]]]); }
  { const g = at(2, 2, 3, 0), B = S.liveBase(rec, g), Bn = S.liveBase(rec, g, { noEn: true }); T('level with 3:00 left: no pull now, but a goal can bring one — walked, its goals into an empty net in the rest, the rest moved by under 0.1 a side (1.70.1 (n)\'s first build; 1.29 had none) — not en: no pull now, the drift trigger\'s price is the card\'s (1.70.1 (n))', () => [B && !B.en && B.enE && B.enE[0] > 0 && B.enE[1] > 0 && Bn && [B.ra - Bn.ra, B.rh - Bn.rh].every(x => x >= -1e-9 && x < 0.1), B && Bn && [B.enE, [B.ra - Bn.ra, B.rh - Bn.rh]]]); }
  { const g = at(1, 4, 3, 0), B = S.liveBase(rec, g); T('(guard) NJD up 3 with 3:00 left: no lift without Real\'s word', () => [B && !B.en, B && B.en]); }
  { const S2 = mk(); set(S2, G(1, 4, 3, '3rd', 3, 0), []); const g = see(S2, G(1, 4, 3, '3rd', 3, 0, note('Empty Net', 'NYR EN', TEAMS[0].avatar)), Date.now(), []), B = S2.liveBase(rec, g);
    const Bn = S2.liveBase(rec, g, { noEn: true }); // (1.70.1 (n): the walk's rest whole — no enD; against the price without the pull or the notice)
    T('Real\'s "Empty Net" (NYR down 3, its goalie out): priced at once — NJD\'s rest lifted by the empty net', () => [B && B.en && Bn && B.rh - Bn.rh > 0.15 && B.enE && B.enE[1] > 0.15, B && Bn && [B.rh - Bn.rh, B.enE]]); }
  { const S2 = mk(); const g0 = set(S2, G(2, 3, 3, '3rd', 4, 30), []), B0 = S2.liveBase(rec, g0); const g = see(S2, G(2, 3, 3, '3rd', 4, 30, note('Empty Net', 'NYR EN')), Date.now(), []), B = S2.liveBase(rec, g);
    T('Real\'s "Empty Net" with NYR down 1 at 4:30 (an early pull): more than the pull the walk expected later', () => [B0 && B && B.rh > B0.rh + 0.2 && B.ra > B0.ra, [B0 && [B0.ra, B0.rh], B && [B.ra, B.rh]]]); }
  T('the walk: what the pull adds is never below nothing, the leader\'s (into the empty net) the larger; its chances are chances', () => { const w = S.nhlWalk(2, 3, 180, 2.6 / 3600, 3.0 / 3600, null, null), lv = S.nhlWalk(2, 2, 30, 2.6 / 3600, 3.0 / 3600, null, null); return [w && w.d[0] > 0 && w.d[1] > w.d[0] && w.pEN[1] > w.pEN[0] && w.any >= w.pEN[1] && w.any <= 1 && lv && lv.any < 0.01, [w, lv && lv.any]]; });
}

// ─────────────────────────────── 5. the empty-net question in play ───────────────────────────────
{
  const S = mk(), rec = REC();
  const at = (a, h, m, s, o = {}) => set(S, G(a, h, 3, '3rd', m, s, o), [['1st', 1, 1], ['2nd', 0, 1], ['3rd', a - 1, h - 2]]);
  const q = (market, pick, team, g, box = [], o) => S.trackPick({ market, pick, team, counts: 'other', confidence: 60, reason: 'r' }, false, rec, g, box, o);
  const g = at(2, 3, 3, 0), any = q('Empty Net Goal Scored', 'Yes', 'game', g), no = q('Empty Net Goal Scored', 'No', 'game', g), njd = q('NJD Empty Net Goal', 'Yes', 'NJD', g), nyr = q('NYR Empty Net Goal', 'Yes', 'NYR', g);
  // (1.70.3 (B): the card says when the side behind likely pulls — pullSay, from the walk's own PULL_RS — where 1.65.0 (e) said only "the
  //  goalie pull is likely late" / "a pull late if it stays within two"; the price is as before — tests/v1703b_unit.js guards it against 1.70.2)
  T('"Empty Net Goal Scored · Yes", NJD up 1 with 3:00 left: priced in play (1.64.5: "not priced live yet") — "NJD up 1 with 3:00 left — NYR likely pulls its goalie from about 1:40 left at 1 down" (1.70.3 (B); 1.65.0 (e): "— the goalie pull is likely late")', () => [any && !any.done && any.p > 0.15 && any.p < 0.6 && /^NJD up 1 with 3:00 left — NYR likely pulls its goalie from about 1:40 left at 1 down$/.test(any.txt) && any.en, any && [pct(any), any.txt]]);
  T('…its No the other side of it', () => [any && no && near(any.p + no.p, 1, 1e-12), [pct(any), pct(no)]]);
  T('…a side\'s own: NJD\'s (into NYR\'s empty net) most of it, NYR\'s (the extra attacker\'s side) small', () => [njd && nyr && njd.p > 0.15 && nyr.p < 0.05 && nyr.p >= 0 && njd.p <= any.p + 1e-9, [pct(njd), pct(nyr)]]);
  const g15 = set(S, G(1, 2, 3, '3rd', 15, 0), [['1st', 0, 1], ['2nd', 1, 1], ['3rd', 0, 0]]), e15 = q('Empty Net Goal Scored', 'Yes', 'game', g15);
  // (1.70.3 (B)'s review: before the 3rd's last 10:00 the condition and the period — the switch the level case has, ENW_FROM)
  T('…with 15 minutes left in a one-goal game: priced too, in words that say why ("if it stays 1 down, NYR likely pulls its goalie from about 1:40 left in the 3rd" — 1.70.3 (B); 1.65.0 (e): "a pull late if it stays within two")', () => [e15 && /^NJD up 1 with ~15 min left — if it stays 1 down, NYR likely pulls its goalie from about 1:40 left in the 3rd$/.test(e15.txt) && e15.p > 0.1, e15 && [pct(e15), e15.txt]]);
  const Sn = mk(); set(Sn, G(2, 3, 3, '3rd', 1, 40), []); const gn = see(Sn, G(2, 3, 3, '3rd', 1, 40, note('Empty Net', 'NYR EN')), Date.now(), []);
  const en1 = Sn.trackPick({ market: 'Empty Net Goal Scored', pick: 'Yes', team: 'game', counts: 'other', confidence: 60, reason: 'r' }, false, rec, gn, []);
  T('…with Real\'s "Empty Net" on: "NYR\'s net is empty — NJD up 1 with 1:40 left"', () => [en1 && /^NYR's net is empty — NJD up 1 with 1:40 left/.test(en1.txt) && en1.p > 0.15, en1 && [pct(en1), en1.txt]]);
  T('(guard) the drift trigger\'s price (noEn): left out', () => { const x = q('Empty Net Goal Scored', 'Yes', 'game', g, [], { noEn: true }); return [!x, x]; });
  const go = set(S, G(3, 3, 4, 'OT', 3, 0), [['1st', 1, 1], ['2nd', 1, 1], ['3rd', 1, 1], ['OT', 0, 0]]);
  T('(guard) in overtime: left as 1.64.5 had it', () => { const x = q('Empty Net Goal Scored', 'Yes', 'game', go); return [!x, x]; });
  // the box: a side's empty-net goal, and a final's "none" only from a box that holds every goal
  const sk = (tid, id, n) => ({ playerId: id, teamId: tid, position: 'C', player: { firstName: 'A', lastName: 'P' + id }, statValues: sv({ g: String(n), a: '0' }) });
  const gk = (tid, id, s) => ({ playerId: id, teamId: tid, position: 'G', player: { firstName: 'G', lastName: 'K' + id }, statValues: sv({ 'sv/s': s }) });
  const box = [sk(1, 11, 1), sk(1, 12, 1), gk(1, 13, '25/28'), sk(2, 21, 2), sk(2, 22, 2), gk(2, 23, '28/30')]; // NJD's 4th into the empty net
  const g4 = set(S, G(2, 4, 3, '3rd', 0, 30), [['1st', 1, 1], ['2nd', 0, 1], ['3rd', 1, 2]]);
  T('"NJD Empty Net Goal · Yes" after NJD\'s empty-netter (its skaters\' 4, NYR\'s goalie\'s 3 against): won — a side\'s own, from the box', () => { const x = q('NJD Empty Net Goal', 'Yes', 'NJD', g4, box); return [x && x.done === 'won' && /NJD scored an empty-net goal/.test(x.txt), x && [x.done, x.txt]]; });
  T('(guard) …"NYR Empty Net Goal · Yes" is not won by it', () => { const x = q('NYR Empty Net Goal', 'Yes', 'NYR', g4, box); return [!(x && x.done === 'won'), x && x.done]; });
  const fin = (a, h) => set(S, G(a, h, 3, 'Final', 0, 0, { status: 'final', isClosed: true }), [['1st', 1, 1], ['2nd', 0, 1], ['3rd', a - 1, h - 2]]);
  const zero = [sk(1, 11, 0), gk(1, 13, '0/0'), sk(2, 21, 0), gk(2, 23, '0/0')];
  T('a 2-3 final with an all-zero box (Real had no stats for it): "Empty Net Goal Scored · No" is not settled from it (1.64.5 called it won)', () => { const x = q('Empty Net Goal Scored', 'No', 'game', fin(2, 3), zero); return [!(x && x.done), x && [x.done, x.txt]]; });
  const full = [sk(1, 11, 2), gk(1, 13, '25/28'), sk(2, 21, 3), gk(2, 23, '30/32')];
  T('(guard) a 2-3 final whose box holds every goal, each on a goalie: No is won', () => { const x = q('Empty Net Goal Scored', 'No', 'game', fin(2, 3), full); return [x && x.done === 'won', x && [x.done, x.txt]]; });
  T('…and "NYR Empty Net Goal · No" won from the same box (1.64.5 left a side\'s to the review)', () => { const x = q('NYR Empty Net Goal', 'No', 'NYR', fin(2, 3), full); return [x && x.done === 'won' && /no empty-net goal by NYR/.test(x.txt), x && [x.done, x.txt]]; });
}

// ─────────────────────────────── 6. the LIVE line and the Total tile ───────────────────────────────
{
  const S = mk(), rec = REC();
  set(S, G(1, 1, 2, '2nd', 10, 0), PER2);
  see(S, G(1, 1, 2, '2nd', 10, 0, note('5 on 4, 2:00 remaining, TV timeout', 'NYR PP')), Date.now(), PER2);
  const h = tryF(() => S.nhlLiveHtml(rec));
  T('the LIVE line: "NYR on the power play · 2:00 left — a goal in it ~20%" (the league\'s conversion over a minor), its time ticking with the clock', () => [strip(h) === 'NYR on the power play · 2:00 left — a goal in it ~20%' && /class="lt" data-t="1" data-s="120"[^>]*data-cw="1"/.test(h), strip(h)]);
  T('…with no reading at all: the league\'s numbers, the same words', () => [strip(S.nhlLiveHtml(null)) === 'NYR on the power play · 2:00 left — a goal in it ~20%', strip(S.nhlLiveHtml(null))]);
  T('…drawn on the LIVE line itself (predHtml\'s liveNow) and on the Total tile (ladTot) — both from the newest reading (review of 1.65.0: one power play, one chance on the screen)', () => [/\$\{nhlLiveHtml\(\(cur\.preds && latestRec\(cur\.preds\)\) \|\| r\)\}<\/div>`/.test(SRC) && /if \(sp === 'nhl'\) drop = `\$\{nhlTileHtml\(rl\)\}(?:\$\{hkTotHtml\(rl\)\})?\$\{drop\}`;/.test(SRC), '']);
  T('the Total tile carries the same line (a tile\'s own row)', () => { const t = S.nhlTileHtml(rec); return [/^<div class="lw nhw"/.test(t) && strip(t) === strip(h), strip(t)]; });
  const S3 = mk(); set(S3, G(1, 1, 2, '2nd', 8, 0), PER2); see(S3, G(1, 1, 2, '2nd', 8, 0, note('5 on 3, 1:20 remaining', 'NJD PP')), Date.now(), PER2);
  T('a 5-on-3: "NJD on a 5-on-3 · 1:20 left — a goal in it ~N%"', () => { const t = strip(S3.nhlLiveHtml(rec)); return [/^NJD on a 5-on-3 · 1:20 left — a goal in it ~(\d+)%$/.test(t) && +/~(\d+)%/.exec(t)[1] > 30, t]; });
  const Se = mk(); const ge = set(Se, G(2, 3, 3, '3rd', 3, 0), [['1st', 1, 1], ['2nd', 0, 1], ['3rd', 1, 1]]);
  const row = strip(tryF(() => Se.nhlLiveHtml(rec))), njd = Se.trackPick({ market: 'NJD Empty Net Goal', pick: 'Yes', team: 'NJD', counts: 'other', confidence: 60, reason: 'r' }, false, rec, ge, []);
  // (1.70.3 (B)'s review: the row says the card's own clause — pullSay — where 1.65.0 (e) said "the goalie pull is likely late")
  T('NJD up 1 with 3:00 left: "NJD up 1, 3:00 left — NYR likely pulls its goalie from about 1:40 left at 1 down, an empty-netter ~N%" (1.70.3 (B); 1.65.0 (e): "— the goalie pull is likely late, …") — N the NJD empty-net line\'s own price', () => { const m = /^NJD up 1, 3:00 left — NYR likely pulls its goalie from about 1:40 left at 1 down, an empty-netter ~(\d+)%$/.exec(row); return [m && njd && +m[1] === Math.round(njd.p * 100), [row, pct(njd)]]; });
  const Sn = mk(); set(Sn, G(2, 3, 3, '3rd', 1, 40), []); see(Sn, G(2, 3, 3, '3rd', 1, 40, note('Empty Net', 'NYR EN')), Date.now(), []);
  T('with Real\'s "Empty Net": "NYR\'s net is empty — NJD up 1, 1:40 left: an empty-netter ~N%"', () => { const t = strip(Sn.nhlLiveHtml(rec)); return [/^NYR's net is empty — NJD up 1, 1:40 left: an empty-netter ~\d+%$/.test(t), t]; });
  const quiet = (S2, g, per, sp = 'nhl') => { set(S2, g, per); S2.cur.sport = sp; return S2.nhlLiveHtml ? S2.nhlLiveHtml(rec) : ''; };
  T('(guard) nothing to say — level with 3:00 left, up 3, up 1 with 8:00 left, a break, a final, overtime, another sport: no line', () => [[quiet(mk(), G(2, 2, 3, '3rd', 3, 0), []), quiet(mk(), G(1, 4, 3, '3rd', 3, 0), []), quiet(mk(), G(2, 3, 3, '3rd', 8, 0), []), quiet(mk(), G(2, 3, 2, '2nd Int', 0, 0), []), quiet(mk(), G(2, 3, 3, 'Final', 0, 0, { status: 'final', isClosed: true }), []), quiet(mk(), G(3, 3, 4, 'OT', 3, 0), []), quiet(mk(), G(2, 3, 3, '3rd', 3, 0), [], 'nba')].every(x => x === ''), '']);
  T('the line\'s words are escaped (a team key Real sent with a tag in it)', () => { const Sk = mk(); const bad = { ...TEAMS[0], key: '<b>X' }; set(Sk, G(1, 1, 2, '2nd', 10, 0, { awayTeam: bad }), PER2); see(Sk, G(1, 1, 2, '2nd', 10, 0, { awayTeam: bad, ...note('5 on 4, 2:00 remaining', null, TEAMS[0].avatar) }), Date.now(), PER2); const t = Sk.nhlLiveHtml(rec); return [/&lt;b&gt;X on the power play/.test(t) && !/<b>X/.test(t), t]; });
}

// ─────────────────────────────── 7. Wait for the drop's next goal ───────────────────────────────
{
  const store = {}, S = mk(store), rec = REC(), u = tp('Total Goals', 'Under 6.5', 'game');
  rec.pred.team_picks = [u];
  const put = g => { set(S, g, PER2); Object.assign(S.cur, { data: rec, preds: { pre: rec } }); };
  put(G(1, 1, 2, '2nd', 10, 0)); const p0 = S.scalpPlan(u, rec, true);
  put(G(1, 1, 2, '2nd', 10, 0)); see(S, G(1, 1, 2, '2nd', 10, 0, note('5 on 3, 2:00 remaining', 'NYR PP')), Date.now(), PER2); Object.assign(S.cur, { data: rec, preds: { pre: rec } });
  const p1 = S.scalpPlan(u, rec, true);
  T('a 5-on-3 on: the next goal is due sooner — the held minute worked out again with it (1.64.5 kept the minute it had named)', () => [p0 && p1 && Number.isFinite(+p0.min) && Number.isFinite(+p1.min) && +p1.min < +p0.min, [p0 && p0.txt, p1 && p1.txt]]);
  see(S, G(1, 1, 2, '2nd', 9, 0, note('', null)), Date.now() + 1000, PER2); Object.assign(S.cur, { data: rec, preds: { pre: rec } });
  const p2 = S.scalpPlan(u, rec, true);
  T('…the power play over with no goal: worked out again from there, never the power play\'s minute held', () => [p2 && p1 && Number.isFinite(+p2.min) && +p2.min > +p1.min, [p1 && p1.txt, p2 && p2.txt]]);
}

// ─────────────────────────────── 8. the side's power play kept with the reading ───────────────────────────────
{
  const S = load(['stateReadings']), A = 11, H = 22, NOW = new Date('2026-12-15T00:00:00Z');
  const days = n => new Date(+NOW - n * 864e5).toISOString(), deep = {}, metas = [];
  const box = (id, tid, ago, ppo, pp, oppo, opp) => { const o = 900 + id; deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: tid, statValues: sv({ sog: 30, ppo, 'pp%': pp }) }, { teamId: o, statValues: sv({ sog: 28, ppo: oppo, 'pp%': opp }) }], periods: [] }, playerBoxScores: [], metadata: {} };
    metas.push({ id, sport: 'nhl', status: 'final', isClosed: true, dateTime: days(ago), awayTeamId: tid, homeTeamId: o, awayTeamScore: 3, homeTeamScore: 2 }); };
  box(400, A, 1, 4, 25, 3, 0); box(401, A, 3, 4, 50, 4, 25); box(402, A, 5, 2, 0, 3, 33.3);
  box(500, H, 2, 3, 33.3, 4, 25); box(501, H, 4, 3, 0, 2, 0); box(502, H, 6, 4, 25, 3, 0);
  const game = { id: 1, sport: 'nhl', season: 2027, status: 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H };
  const d = { game, live: false, stats: {}, players: { players: [] }, teamIds: [A, H], deep, key: [], feeds: [], teamData: [null, { games: metas }, null, null, { games: [] }, null], teamFeeds: [{ games: metas }, { games: [] }], flow: { perTeam: {}, sums: {}, sched: {} }, extra: { pbp: {}, tags: {} } };
  const L = []; let err = null; try { S.stateReadings(d, L, { tk: t => (t === A ? 'NYR' : t === H ? 'NJD' : 'T' + t), sport: 'nhl', solo: false, game, pools: {} }); } catch (e) { err = e.message; }
  const txt = L.join('\n'), said = [...txt.matchAll(/Tonight — (NYR|NJD)'s power play against [A-Z]+'s kill: [^\n]*? at ~(\d+)%/g)].map(m => [m[1], +m[2]]);
  T('SPECIAL TEAMS MATCHUP\'s rate for each side tonight is kept on the briefing\'s data (ppr: [away, home]) — the same as the section says', () => [!err && Array.isArray(d.ppr) && said.length === 2 && said.every(([k, v]) => Math.round(d.ppr[k === 'NYR' ? 0 : 1] * 100) === v), { err, ppr: d.ppr, said }]);
  T('…and saved with an NHL reading (out.ppr, 3 decimals)', () => [/if \(sport === 'nhl' && Array\.isArray\(data\.ppr\) && data\.ppr\.some\(v => Number\.isFinite\(v\)\)\) out\.ppr = data\.ppr\.slice\(0, 2\)\.map\(v => \(Number\.isFinite\(v\) \? \+\(\+v\)\.toFixed\(3\) : null\)\);/.test(SRC), '']);
}

// ─────────────────────────────── 9. the rates are documented constants ───────────────────────────────
{
  const S = load(['PP_CONV', 'PP_LEN', 'PP_N', 'SH_RATE', 'ENW_FROM', 'ENW_RAMP', 'ENW_SAY']);
  T('the constants: 20% a power play over a 2-minute minor, a 5-on-3 3× and a 4-on-3 1.7× a 5-on-4, short-handed 0.75 / 0.4 / 1 a 60, the walk from 10:00 whole from 6:00', () => [S.PP_CONV === 0.2 && S.PP_LEN === 2 && S.PP_N && S.PP_N[54] === 1 && S.PP_N[53] === 3 && S.PP_N[43] === 1.7 && near(S.SH_RATE[54], 0.75 / 3600) && near(S.SH_RATE[53], 0.4 / 3600) && near(S.SH_RATE[43], 1 / 3600) && S.ENW_FROM === 600 && S.ENW_RAMP === 240 && S.ENW_SAY === 360, '']);
  T('…each with its source in words (general hockey knowledge — never Kalshi, never a measured feed)', () => { const i = SRC.indexOf('const PP_CONV = 0.2;'), blk = i < 0 ? '' : SRC.slice(i, i + 1400); return [i > 0 && /\/\/ \(the share of power plays scored on/.test(blk) && /\/\/ \(minutes of a minor/.test(blk) && /\/\/ \(a 5-on-3 scores/.test(blk) && /\/\/ \(short-handed goals/.test(blk) && !/kalshi/i.test(blk), '']; });
}

// ─────────────────────────────── 10. the review of 1.65.0 (e) ───────────────────────────────
// E1 — Real's "Empty Net" is a pull only in the 3rd's last 10:00: earlier it is a delayed penalty's extra attacker (nothing priced on it)
{
  const rec = REC(), EN = { market: 'Empty Net Goal Scored', pick: 'Yes', team: 'game', counts: 'other', confidence: 60, reason: 'r' };
  const pair = (a, h, per, pn, m, sec, parts) => {
    const S0 = mk(), g0 = set(S0, G(a, h, per, pn, m, sec), parts), B0 = S0.liveBase(rec, g0), q0 = S0.trackPick(EN, false, rec, g0, []), l0 = S0.nhlLiveHtml(rec);
    const S1 = mk(); set(S1, G(a, h, per, pn, m, sec), parts); const g1 = see(S1, G(a, h, per, pn, m, sec, note('Empty Net', 'NYR EN', TEAMS[0].avatar)), Date.now(), parts);
    const B1 = S1.liveBase(rec, g1), q1 = S1.trackPick(EN, false, rec, g1, []), l1 = S1.nhlLiveHtml(rec);
    return { B0, B1, q0, q1, l0, l1, seen: S1.nhlSeen };
  };
  const x1 = tryF(() => pair(0, 1, 1, '1st', 10, 0, [['1st', 0, 1]])) || {};
  T('"Empty Net" (context "NYR EN") with NYR 0-1 down, 10:00 of the 1st (a delayed penalty): liveBase\'s rest exactly as with no notice', () => [x1.B0 && x1.B1 && x1.B1.ra === x1.B0.ra && x1.B1.rh === x1.B0.rh && !x1.B1.en && x1.seen && x1.seen.en === null, [x1.B0 && [x1.B0.ra, x1.B0.rh], x1.B1 && [x1.B1.ra, x1.B1.rh, x1.B1.enD]]]);
  T('…the LIVE line and "Empty Net Goal Scored · Yes" exactly as with no notice (never "NYR\'s net is empty … ~85%")', () => [x1.l1 === x1.l0 && x1.q0 && x1.q1 && x1.q1.p === x1.q0.p && x1.q1.txt === x1.q0.txt && !/net is empty/.test(x1.q1.txt), [strip(x1.l1), pct(x1.q0), pct(x1.q1), x1.q1 && x1.q1.txt]]);
  const x2 = tryF(() => pair(1, 2, 3, '3rd', 15, 0, [['1st', 0, 1], ['2nd', 1, 1], ['3rd', 0, 0]])) || {};
  T('…nor with 15:00 left in the 3rd (before the 3rd\'s last 10:00)', () => [x2.B1 && x2.B0 && x2.B1.ra === x2.B0.ra && x2.B1.rh === x2.B0.rh && x2.q1 && x2.q0 && x2.q1.p === x2.q0.p, [x2.B0 && x2.B0.enD, x2.B1 && x2.B1.enD]]);
  const x3 = tryF(() => pair(2, 3, 3, '3rd', 9, 0, [['1st', 1, 1], ['2nd', 0, 1], ['3rd', 1, 1]])) || {};
  T('(guard) …with 9:00 left in the 3rd, NYR down 1: Real\'s word priced at once — more than the walk alone', () => [x3.B0 && x3.B1 && x3.B1.en && x3.B1.rh > x3.B0.rh + 0.1 && x3.seen && x3.seen.en === 'a', [x3.B0 && x3.B0.enD, x3.B1 && x3.B1.enD]]);
  T('(guard) …another game\'s own notice (the second panel, the list) read the same way: "Empty Net" in the 1st prices nothing', () => { const S = mk(); set(S, G(1, 1, 2, '2nd', 10, 0), PER2); const other = { ...G(0, 1, 1, '1st', 10, 0, note('Empty Net', 'NYR EN')), id: 88 }, plain = { ...G(0, 1, 1, '1st', 10, 0), id: 88 }; const a = S.liveBase(rec, other), b = S.liveBase(rec, plain); return [a && b && a.ra === b.ra && a.rh === b.rh && !a.en, [a && a.enD, b && b.enD]]; });
}
// E2 — the empty-net question has no price at the kick-off stand-in or a reading's own moment (1.64.5 had none: the price check never cuts
// Claude's number to the walk's)
{
  const S = load(['supportOf', 'priceCheck', 'cur', 'trackPick', 'nhlQuiet']); Object.assign(S.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 77 }, key: 'nhl:77', game: G(0, 0, 1, '', 20, 0, { status: 'scheduled' }), livePeriods: [], liveBox: [], liveTeamBox: [] });
  const rec = REC(), kick = { ...G(0, 0, 1, '', 20, 0), fracKnown: 1, kickoff: true };
  const picks = () => [{ market: 'Empty Net Goal Scored', pick: 'Yes', team: 'game', counts: 'other', confidence: 62, reason: 'r' }, { market: 'NJD Empty Net Goal', pick: 'Yes', team: 'NJD', counts: 'other', confidence: 45, reason: 'r' }];
  T('(guard) a pre-game reading\'s "Empty Net Goal Scored · Yes 62%" and "NJD Empty Net Goal · Yes 45%": no support at the kick-off stand-in', () => { const v = picks().map(t => S.supportOf(t, false, false, rec, kick, [])); return [v.every(x => x == null), v]; });
  T('(guard) …so the price check keeps them at 62% and 45%, as 1.64.5 did', () => { const pred = { team_picks: picks(), player_props: [] }; S.priceCheck(pred, 'nhl', (t, isProp, alt) => S.supportOf(t, isProp, alt, rec, kick, []), () => false); return [pred.team_picks[0].confidence === 62 && pred.team_picks[1].confidence === 45 && !pred.team_picks[0].cut && !pred.team_picks[1].cut, pred.team_picks.map(t => [t.confidence, t.cut])]; });
  const live = REC({ live: { away: 2, home: 3, period: '3rd', pnum: 3, clock: '3:00' }, frac: 0.05, fracRaw: 0.05 });
  Object.assign(S.cur, { game: G(2, 3, 3, '3rd', 3, 0), livePeriods: rows([['1st', 1, 1], ['2nd', 0, 1], ['3rd', 1, 1]]) });
  const gNow = G(2, 3, 3, '3rd', 3, 0);
  T('an in-game reading\'s own moment (run()\'s lend — nhlQuiet), NJD up 1 with 3:00 left: no support for the empty-net question (the live card prices it)', () => { const v = picks().map(t => S.nhlQuiet(() => S.supportOf(t, false, false, live, gNow, []))), w = S.trackPick(picks()[0], false, live, gNow, []); return [v.every(x => x == null) && w && Number.isFinite(w.p), [v, w && pct(w)]]; });
}
// E3 — what a reading prices at its own moment and the lines sent to Claude never carry Real's notice (1.57's rule)
{
  const rec = REC(), t = tp('NYR Team Total', 'Over 2.5', 'NYR');
  const S = mk(); const g0 = set(S, G(1, 1, 2, '2nd', 10, 0), PER2), p0 = P(S, t, rec, g0);
  const g = see(S, G(1, 1, 2, '2nd', 10, 0, note('5 on 3, 2:00 remaining', 'NYR PP')), Date.now(), PER2), copy = { ...g };
  const shown = P(S, t, rec, copy), held = P(S, t, rec, copy, { noNote: true });
  T('(guard) NYR on a 5-on-3: the line Claude is sent ("~N% now (…)") is priced as with no notice — trackPick\'s noNote', () => [p0 && held && held.p === p0.p && held.txt === p0.txt, [pct(p0), pct(held), held && held.txt]]);
  T('…while the card on screen prices the 5-on-3', () => [shown && p0 && shown.p > p0.p + 0.05, [pct(p0), pct(shown)]]);
  T('…and the reading\'s own moment (nhlQuiet — run()\'s lend and lendMoment) the same: the support and live0 without it', () => { const a = S.nhlQuiet(() => S.trackPick(t, false, rec, copy, [])), b = S.nhlQuiet(() => S.liveBase(rec, copy)); return [a && p0 && a.p === p0.p && b && !b.pp && !b.ppD, [pct(a), b && b.pp]]; });
  const S2 = mk(); set(S2, G(2, 3, 3, '3rd', 1, 40), []); const n2 = see(S2, G(2, 3, 3, '3rd', 1, 40, note('Empty Net', 'NYR EN')), Date.now(), []);
  const B2 = S2.liveBase(rec, { ...n2 }, { noNote: true }), B2s = S2.liveBase(rec, { ...n2 });
  T('with Real\'s "Empty Net" on: a reading\'s moment keeps the late pull by the score and the clock alone, the card more with Real\'s word', () => [B2 && B2.en && B2s && B2s.en && B2s.rh > B2.rh, [B2 && B2.enD, B2s && B2s.enD]]);
  T('…and the empty-net line sent to Claude never says "NYR\'s net is empty" (no price at a reading\'s moment)', () => { const e = S2.trackPick({ market: 'Empty Net Goal Scored', pick: 'Yes', team: 'game', counts: 'other', confidence: 40, reason: 'r' }, false, rec, { ...n2 }, [], { noNote: true }), e2 = S2.trackPick({ market: 'Empty Net Goal Scored', pick: 'Yes', team: 'game', counts: 'other', confidence: 40, reason: 'r' }, false, rec, { ...n2 }, []); return [!e && e2 && /net is empty/.test(e2.txt), [e, e2 && e2.txt]]; });
  // (moved by 1.79.0, D-10: the first and the third are priced inside lendHeld — with another game on screen, the read game's own box —, noNote as before)
  T('run(): the earlier picks\' lines (# SECOND LOOK, # KEEP THE EARLIER LINES, # PICKS FROM EARLIER READINGS) pass noNote; lend and lendMoment price the moment in nhlQuiet', () => {
    // (1.84.18, R-010, his decision 5, Dec 24 2026: heldOf — the shown picks and the kept props, which are no picks any more)
    const ok = /const moved = lastRec \? heldOf\(lastRec\.pred\)\.map\(\(\[t, isProp\]\) => \{ const st = lendHeld\(\(\) => anchorLive\(trackPick\(t, isProp, lastRec, now, data\.stats\?\.playerBoxScores, \{ noNote: true \}\), t\)\);/.test(SRC)
      && /st = lendNow\(\(\) => trackPick\(e\.t, e\.isProp, e\.r, now, data\.stats\?\.playerBoxScores, \{ noNote: true \}\)\);/.test(SRC)
      && /const held = \[\.\.\.heldSeen\.values\(\)\]\.map\(\(\{ t, isProp, r \}\) => \{ let st = null; try \{ st = lendHeld\(\(\) => anchorLive\(trackPick\(t, isProp, r, now, data\.stats\?\.playerBoxScores, \{ noNote: true \}\), t\)\);/.test(SRC)
      && (SRC.match(/try \{ return nhlQuiet\(fn\); \} finally \{ Object\.assign\(cur, keep\); \} \};/g) || []).length === 2;
    return [ok, '']; });
}
// E4 — a power play or Real's empty net begun or gone asks for a draw (stopSee true), so the cards drop its lift with the row
{
  const S = mk(); const t0 = Date.now() - 125e3;
  set(S, G(1, 1, 2, '2nd', 10, 0), PER2);
  S.stopSee(null, S.cur.game, t0 - 1000, 'store', S.pickGame(G(1, 1, 2, '2nd', 10, 1)));
  let g = G(1, 1, 2, '2nd', 10, 0, note('5 on 3, 2:00 remaining', 'NYR PP'));
  const s1 = S.stopSee(S.cur.game, g, t0, 'store', S.pickGame(g)); set(S, { ...g }, PER2);
  g = G(1, 1, 2, '2nd', 9, 50, note('5 on 3, 2:00 remaining', 'NYR PP'));
  const s1b = S.stopSee(S.cur.game, g, t0 + 10e3, 'store', S.pickGame(g)); set(S, { ...g }, PER2);
  g = G(1, 1, 2, '2nd', 8, 0, note('', null));
  const s2 = S.stopSee(S.cur.game, g, t0 + 120e3, 'store', S.pickGame(g)); set(S, { ...g }, PER2);
  T('the power play\'s notice gone (2:00 of play later, no goal): stopSee asks for a draw — the cards drop its lift', () => [s1 === true && s2 === true, [s1, s2]]);
  T('(guard) the same power play seen again with the same words: no draw asked for each sighting (no churn)', () => [s1b === false, s1b]);
  const R = mk(); set(R, G(1, 1, 2, '2nd', 10, 30), PER2);
  const r0 = R.stopSee(R.cur.game, G(1, 1, 2, '2nd', 10, 30), Date.now() - 30e3, 'read'); set(R, G(1, 1, 2, '2nd', 10, 30), PER2);
  const gx = G(1, 1, 2, '2nd', 10, 0, note('5 on 4, 1:12 remaining', 'NYR PP')); R.stopSee(R.cur.game, gx, Date.now() - 20e3, 'read'); set(R, { ...gx }, PER2);
  const gy = G(1, 1, 2, '2nd', 9, 50, note('', null)), r2 = R.stopSee(R.cur.game, gy, Date.now() - 10e3, 'read');
  T('…the 15-second read\'s the same (a notice that stops no clock gone)', () => [r2 === true, [r0, r2]]);
}
// E5 — the same words of a new power play, with no sighting since the last (the tab hidden): a new power play, never the old one's clock
{
  const rec = REC(), S = mk(), t0 = Date.now() - 400e3;
  set(S, G(1, 1, 2, '2nd', 15, 0), PER2);
  see(S, G(1, 1, 2, '2nd', 15, 0, note('5 on 4, 2:00 remaining, TV timeout', 'NYR PP')), t0, PER2);
  const g = see(S, G(1, 1, 2, '2nd', 9, 0, note('5 on 4, 2:00 remaining, TV timeout', 'NYR PP')), Date.now(), PER2);
  T('NYR\'s second power play first seen at 9:00 of the 2nd with the first one\'s words (6:40 since the last sighting): priced, 2:00 of it', () => { const x = S.nhlAt(g, 1740, 1, 1), B = S.liveBase(rec, g); return [x && x.pp && near(x.pp.rem, 120, 1e-6) && B && B.pp && strip(S.nhlLiveHtml(rec)) === 'NYR on the power play · 2:00 left — a goal in it ~20%', [x, strip(S.nhlLiveHtml(rec))]]; });
  const S2 = mk(); set(S2, G(1, 1, 2, '2nd', 12, 0), PER2);
  see(S2, G(1, 1, 2, '2nd', 12, 0, note('5 on 4, 2:00 remaining', 'NYR PP')), Date.now() - 170e3, PER2);
  const g2 = see(S2, G(1, 1, 2, '2nd', 9, 30, note('5 on 4, 2:00 remaining', 'NYR PP')), Date.now() - 20e3, PER2);
  T('…a recent sighting whose power play has run out by the clock (2:30 of play since) and the same words: a new one too', () => { const x = S2.nhlAt(g2, 1770, 1, 1); return [x && x.pp && near(x.pp.rem, 120, 1e-6), x]; });
}

// E6 — the LIVE line prices its rows from the same reading as the Total tile (the newest): one power play, one chance on the screen
{
  const S = load([...NAMES, 'predHtml0']); Object.assign(S.cur, { sport: 'nhl', watch: { sport: 'nhl', id: 77 }, key: 'nhl:77' });
  const pre = REC(), live = REC({ at: Date.now() - 600e3, live: { away: 1, home: 1, period: '2nd', pnum: 2, clock: '11:00' }, frac: 0.5, fracRaw: 0.5, ppr: [0.26, 0.17],
    pred: { projected_points: { away: 2.5, home: 2.9 }, period_points: [], winner: { team: 'NJD', win_probability: 55 }, team_picks: [], player_props: [] } });
  set(S, G(1, 1, 2, '2nd', 10, 0), PER2); see(S, G(1, 1, 2, '2nd', 10, 0, note('5 on 4, 2:00 remaining', 'NYR PP')), Date.now(), PER2);
  Object.assign(S.cur, { preds: { pre, live }, data: pre });
  T('on the pre-game tab (a reading saved by 1.64.5 — no ppr) with an in-game reading of 26% saved: the LIVE line says the tile\'s ~26%, never ~20%', () => { const h = strip(S.predHtml0()), m = /NYR on the power play · 2:00 left — a goal in it ~(\d+)%/.exec(h), t = strip(S.nhlTileHtml(live)); return [m && +m[1] === 26 && t === 'NYR on the power play · 2:00 left — a goal in it ~26%', [m && m[0], t]]; });
}
done();
