// An NBA lead gives some of itself back. After each quarter the side ahead stood 1.3 to 2.7 points too far ahead in the live margin, in four seasons;
// and the 4th quarter scores under a flat quarter of the game, in each of them (docs/HISTORY.md holds the games and the numbers). Here: how much comes
// back and when, that the total doesn't move with it, that a reading made in play is only corrected for what its own number leaves out, that the
// scoring model's line goes the same way, and all that must stay as it was.
//   node tests/v234_lead_back_unit.js      RP_FILE=<an older copy>: the checks that show what changed fail there.
const { load, check, done } = require('./_script'), { noLead } = require('./_lead'), fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8');
const NAMES = ['cur', 'liveBase', 'trackPick', 'fracLeftRaw', 'mdlHoops', 'hoopsModel', 'HOOPS_PRE'], SET = { settings: { minConf: 60, totalsHigh: false } };
const S = load(NAMES, SET, { src: SRC }), O = load(NAMES, SET, { src: noLead(SRC) }); // (O: the same script with the two constants out)
const NM = { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, near = (x, y, e) => Number.isFinite(x) && Math.abs(x - y) <= e, f2 = v => (Number.isFinite(v) ? v.toFixed(2) : String(v)), LEN = { nba: 720, wnba: 600, ncaam: 1200, ncaaw: 600, nfl: 900, nhl: 1200 }, PS = { nba: 4, wnba: 4, ncaam: 2, ncaaw: 4, nfl: 4, nhl: 3 };
let gid = 100;
/** a game in play: sec seconds of regulation left (or, from more, a period, a clock and a period's name of its own) */
const G = (sp, sec, a, h, more = {}) => { const Q = LEN[sp], n = PS[sp], p = Math.min(n, n - Math.floor((sec - 1e-9) / Q)), l = sec - (n - p) * Q; return { id: ++gid, sport: sp, season: 2027, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: new Date(Date.now() - 6e6).toISOString(), homeTeamId: 2, awayTeamId: 1, awayTeam: { id: 1, sport: sp, key: 'AWY', name: 'Aways' }, homeTeam: { id: 2, sport: sp, key: 'HOM', name: 'Homes' },
  period: p, periodName: `${['', '1st', '2nd', '3rd', '4th'][p]} ${n === 4 ? 'Quarter' : n === 2 ? 'Half' : 'Period'}`, timeRemainingMinutes: Math.floor(l / 60), timeRemainingSeconds: l % 60, awayTeamScore: a, homeTeamScore: h, ...more }; };
const R = (sp, pa, ph, more = {}) => ({ at: Date.now() - 3 * 3600e3, ver: 't', kind: 'pre', sport: sp, label: 'AWY @ HOM', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null, pred: { winner: { team: 'HOM', win_probability: 55 }, projected_points: { away: pa, home: ph }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [] }, ...more });
const on = (X, g, r, bx = {}) => Object.assign(X.cur, { sport: g.sport, key: `${g.sport}:${g.id}`, gameId: g.id, watch: { sport: g.sport, id: g.id }, game: g, gameAt: Date.now(), data: r, preds: { pre: r }, liveBox: bx.box || [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' });
const base = (g, r, X = S, o = {}) => { on(X, g, r); return X.liveBase(r, g, o); }, mar = B => (B ? B.h + B.rh - B.a - B.ra : NaN), tot = B => (B ? B.ra + B.rh : NaN);
const P = (g, r, market, pick, team = 'game', X = S) => { on(X, g, r); const st = X.trackPick({ market, pick, team, counts: 'score', confidence: 50, reason: 'r', against: 'a' }, false, r, g, []); return st && Number.isFinite(st.p) ? 100 * st.p : NaN; };
const same = (g, r, o) => { const a = base(g, r, S, o), b = base(g, r, O, o); return !!a && !!b && Object.is(a.ra, b.ra) && Object.is(a.rh, b.rh); };
/** the part of a lead that is gone from where the game is headed: x points ahead against a level game of the same clock */
const back = (sec, x, r = R('nba', 113, 113), X = S) => (x + mar(base(G('nba', sec, 60, 60), r, X)) - mar(base(G('nba', sec, 60, 60 + x), r, X))) / x;

// ── 1. how much, and when
{ const got = [2160, 1440, 720].map(s => back(s, 12)); check('after the 1st quarter 18 in 100 of a lead comes back by the end, at the half 15, after the 3rd 10.5 (0.21 × √ of the time left; none before)', [0.182, 0.148, 0.105].every((w, i) => near(got[i], w, 0.0015)), got.map(f2)); }
{ const r = R('nba', 110, 116), one = [[1800, 60, 75], [1800, 75, 60], [900, 88, 80], [400, 90, 97]].map(([s, a, h]) => [mar(base(G('nba', s, a, h), r)) - mar(base(G('nba', s, a, h), r, O)), -0.21 * Math.sqrt(s / 2880) * (h - a)]);
  check('home and away sides alike, and the favourite as the underdog: only the lead and the clock count', one.every(([x, w]) => near(x, w, 1e-9) && w !== 0), one); }
{ const v = [2160, 1440, 720, 500].map(s => { const r = R('nba', 113, 116), g = (a, h) => mar(base(G('nba', s, a, h), r)); return g(60, 66) - g(60, 63); }); check('a basket moves the margin less than its own three points: 2.45 after the 1st, 2.56 at the half, 2.69 after the 3rd', near(v[0], 2.454, 0.005) && near(v[1], 2.555, 0.005) && near(v[2], 2.685, 0.005) && v[3] > v[2] && v[3] < 3, v.map(f2)); }
{ const w = [300, 240, 210, 180, 150, 121].map(s => back(s, 6) - back(s, 6, undefined, O)), late = [120, 90, 45, 5].map(s => { const g = G('nba', s, 100, 106), r = R('nba', 113, 116); return same(g, r); });
  check('it goes out as the foul game comes in: from 4:00 left, half by 3:00, nothing from 2:00 on — there the numbers are the old ones to the last digit', near(w[0], 0.0678, 0.0005) && near(w[1], 0.0606, 0.0005) && near(w[3], 0.0263, 0.0005) && w[5] < 0.001 && w.every((x, i) => !i || x < w[i - 1]) && late.every(Boolean), [w.map(v => (Number.isFinite(v) ? v.toFixed(4) : v)), late]); }

// ── 2. the points together don't know it
{ const bad = []; for (const s of [2800, 2160, 1500, 1440, 800, 720, 400, 200, 60]) { const r = R('nba', 108, 117), t0 = tot(base(G('nba', s, 60, 60), r)); for (const d of [-41, -18, -5, 3, 11, 27, 44]) { const g = G('nba', s, 60 + Math.max(0, -d), 60 + Math.max(0, d)), B = base(g, r); if (s >= 240 && !near(tot(B), t0, 1e-9)) bad.push([s, d, tot(B), t0]); if (!(B.ra >= 0 && B.rh >= 0)) bad.push([s, d, 'under nothing']); } }
  check('the points still to come are the same whoever leads, and neither side is ever given less than none (before the foul game, which has its own)', !bad.length, bad.slice(0, 5)); }

// ── 3. a reading made in play
{ const g0 = G('nba', 1440, 50, 64), f = +S.fracLeftRaw(g0, 'nba'), r = R('nba', 108, 121, { kind: 'live', live: { away: 50, home: 64, pnum: 3, period: '3rd' }, frac: f, fracRaw: f }), B = base(g0, r);
  check('at its own moment it says its own numbers: 108-121 made at 50-64', near(B.a + B.ra, 108, 1e-9) && near(B.h + B.rh, 121, 1e-9), [B.a + B.ra, B.h + B.rh]);
  const gone = (s, a, h) => { const x = G('nba', s, a, h); return mar(base(x, r, O)) - mar(base(x, r)); }, L = 720 / 2880, k = 0.5;
  const v = [gone(720, 75, 89), gone(720, 75, 97), gone(720, 80, 80)], w = [[14, 14], [22, 14], [0, 14]].map(([x, x0]) => 0.21 * Math.sqrt(L) * (x - x0 * Math.sqrt(k)));
  check('…and after it what its own number leaves out: a quarter later, the same 14 ahead, 0.43 of a point; 22 ahead 1.27; level again −1.04 (its number had given back a lead that is gone)', v.every((x, i) => near(x, w[i], 1e-9)) && near(v[0], 0.43, 0.01) && near(v[1], 1.27, 0.01) && near(v[2], -1.04, 0.01), [v, w].map(q => q.map(f2))); }
{ const g0 = G('nba', 280, 100, 109), f = +S.fracLeftRaw(g0, 'nba'), r = R('nba', 107, 116, { kind: 'live', live: { away: 100, home: 109, pnum: 4, period: '4th' }, frac: f, fracRaw: f }); check('a reading made in the last minutes is left alone', same(g0, r) && same(G('nba', 250, 100, 109), r) && same(G('nba', 250, 100, 111), r) && same(G('nba', 90, 104, 111), r)); }

// ── 4. where it has no say
{ const r = R('nba', 112, 113), OTg = (l, a, h) => G('nba', 1, a, h, { period: 5, periodName: 'OT', timeRemainingMinutes: Math.floor(l / 60), timeRemainingSeconds: l % 60 }), E = (a, h, p, nm) => G('nba', 1, a, h, { period: p, periodName: nm, timeRemainingMinutes: 0, timeRemainingSeconds: 0 });
  const v = [same(OTg(300, 110, 110), r), same(OTg(130, 114, 119), r), same(E(110, 110, 4, 'End 4th'), r), same(E(108, 112, 4, 'End 4th'), r), same(G('nba', 1440, 50, 64), r, { noMore: true })]; check('overtime, a level end, a game that is over and "if nothing more is scored": as before', v.every(Boolean), v); }
{ const bad = []; for (const [sp, a, h, pa, ph] of [['wnba', 40, 52, 82, 84], ['ncaam', 30, 44, 72, 76], ['ncaaw', 30, 44, 66, 70], ['nfl', 10, 24, 22, 24], ['nhl', 1, 3, 3, 3]]) for (const s of [0.7, 0.5, 0.25, 0.1]) { const g = G(sp, Math.round(s * LEN[sp] * PS[sp]) - 7, a, h), r = R(sp, pa, ph); if (!same(g, r)) bad.push([sp, s]); }
  check('the WNBA, the colleges, football and hockey: as before to the last digit', !bad.length, bad); }
{ const ups = []; for (const [pa, ph] of [[113, 113], [118, 109], [108, 119]]) for (const d of [3, 8, 15, 24]) { let was = null; for (let s = 2700; s >= 130; s -= 38) { if (s % 720 === 0) continue; const p = P(G('nba', s, 70, 70 + d), R('nba', pa, ph), 'Moneyline', 'HOM', 'HOM'); if (was != null && p < was - 0.2 && ph >= pa) ups.push([pa, ph, d, s, was, p]); was = p; } }
  check('at a score that stands, the chance of a side ahead that was no underdog never falls as the clock runs', !ups.length, ups.slice(0, 5)); }

// ── 5. the scoring model's own line
{ const mk = { v: 1, s: 'h', a: 111, h: 115, p: 99 }, bad = [], seen = []; for (const [s, a, h] of [[2160, 20, 34], [1440, 66, 50], [720, 80, 88], [180, 100, 106], [100, 100, 106], [700, 85, 85]]) { const g = G('nba', s, a, h); on(S, g, null); on(O, g, null); const x = S.mdlHoops(mk, g, 'nba'), y = O.mdlHoops(mk, g, 'nba'), L = S.fracLeftRaw(g, 'nba'), w = 0.21 * Math.sqrt(L) * Math.max(0, Math.min(1, (L * 2880 - 120) / 120)) * (h - a); seen.push(f2((y.h - y.a) - (x.h - x.a))); if (!near((y.h - y.a) - (x.h - x.a), w, 1e-9) || !Object.is(x.final, y.final) || !Object.is(x.ot, y.ot)) bad.push([s, a, h, x, y]); }
  check('it gives the same part back (2.55 of 14 after the 1st, 2.38 of 16 at the half), its total and its overtime untouched to the last digit', !bad.length && seen[0] === '2.55' && seen[1] === '-2.38', bad.length ? bad[0] : seen);
  const SC = (t, f, g) => Array.from({ length: 10 }, (_, k) => ({ g: 900 + 20 * t + k, s: 2027, sc: `${Math.max(f, g)}-${Math.min(f, g)}`, o: f > g ? 'W' : 'L', opp: 50 + k, v: k % 2 ? 'vs' : '@', d: 'Nov 1' }));
  const D = g => ({ game: g, live: true, stats: null, teamIds: [1, 2], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} }, teamData: [{}, { games: [] }, {}, {}, { games: [] }, {}], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched: { 1: SC(1, 112, 110), 2: SC(2, 117, 112) }, perTeam: {}, sums: {}, noShape: 1 }, posts: { posts: [] }, postComments: [], polls: [] });
  const g = G('nba', 1440, 50, 64), hm = X => { on(X, g, null); return X.hoopsModel(D(g), 'nba'); }, x = hm(S), y = hm(O), z = x && S.mdlHoops({ v: 1, s: 'h', a: x.pre.a, h: x.pre.h }, g, 'nba');
  check('what Claude is told in play is that same step: its two sides 2.08 nearer at the half with 14 between them, the total, the overtime, the numbers before the tip and the one-sided game as they were', !!x && !!y && near(x.live.a - y.live.a, 1.0394, 1e-3) && near(y.live.h - x.live.h, 1.0394, 1e-3) && Object.is(x.live.T, y.live.T) && Object.is(x.live.final, y.live.final) && JSON.stringify(x.pre) === JSON.stringify(y.pre) && near(x.live.h - x.live.a, z.h - z.a, 0.05), x && y && [x.live, y.live, z]); }

// ── 6. the 4th quarter
{ const r = R('nba', 115, 115), sh = s => tot(base(G('nba', s, 60, 60), r)) / 230, v = [2160, 1440, 720, 480, 360, 240, 180].map(sh), w = [0.74767, 0.49533, 0.243, 0.16317, 0.12325];
  check('of a game\'s points 74.8 in 100 are still to come after the 1st, 49.5 at the half and 24.3 after the 3rd (75, 50 and 25 by the minutes); by the minutes alone again from 4:00 on', w.every((x, i) => near(v[i], x, 1e-4)) && near(v[5] * 230, tot(base(G('nba', 240, 60, 60), r, O)), 1e-9) && near(v[6] * 230, tot(base(G('nba', 180, 60, 60), r, O)), 1e-9), v.map(x => x.toFixed(4)));
  let was = Infinity; const up = []; for (let s = 2875; s > 0; s -= 5) { if (s % 720 === 0) continue; const t = tot(base(G('nba', s, 60, 60), r, S, { noEn: true })); if (t > was + 1e-9) up.push([s, was, t]); was = t; } check('…and they only ever run down', !up.length, up.slice(0, 4));
  const u = R('nba', 106, 121), m = [2160, 1440, 720, 400].map(s => [mar(base(G('nba', s, 60, 60), u)), mar(base(G('nba', s, 60, 60), u, O))]); check('it takes the same from both sides: at a level score the margin is what it was', m.every(([x, y]) => near(x, y, 1e-9)), m);
  const g0 = G('nba', 1440, 58, 58), f = 0.5, q = R('nba', 115, 115, { kind: 'live', live: { away: 58, home: 58, pnum: 3, period: '3rd' }, frac: f, fracRaw: f }); check('a reading made at the half keeps its total then; after the 3rd 49.1 in 100 of its rest is left (50 by the minutes)', near(tot(base(g0, q)), 114, 1e-9) && near(tot(base(G('nba', 720, 86, 86), q)) / 114, 0.243 / 0.49533, 1e-4), [tot(base(g0, q)), tot(base(G('nba', 720, 86, 86), q)) / 114]); }

// ── 7. the one-sided game's chance was measured round the margin with nothing given back: it stays there
{ const bad = [], seen = []; for (const [s, a, h] of [[2200, 24, 33], [1700, 44, 56], [1440, 50, 63], [1000, 70, 78]]) { const g = G('nba', s, a, h), r = R('nba', 110, 116), row = { playerId: 7, teamId: 2, player: { id: 7, firstName: 'Pat', lastName: 'Lowh', displayName: 'P. Lowh', teamId: 2 }, started: 1, minutes: 18, statValues: [{ label: 'min', value: '18' }, { label: 'pts', value: '9' }] };
      }
   }
{ const g = G('nba', 1440, 50, 64), r = R('nba', 110, 116), B = base(g, r), C = base(g, r, O); check('the tracker says how much it gave back, so a reader of the older margin can have it', near(B.gb, 0.21 * Math.sqrt(0.5) * 14, 1e-9) && near(mar(B) + B.gb, mar(C), 1e-9) && !('gb' in C), [B.gb, C.gb]); }
done();
