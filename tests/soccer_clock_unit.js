// Soccer's own clock: what is still to come is counted in minutes of play — the added time played like any other — each weighed by how often
// goals, shots and cards come then; what the score does to each side by the minutes left; and how sure the rest is. The older numbers ran out
// too early (at 80' 0.37 goals said, 0.55 came on 396 matches), so late Unders, leads and draws were said too high.
//   node tests/soccer_clock_unit.js      RP_FILE=<an older copy>: the checks that show what changed fail there.
const { load, check, done } = require('./_script'), fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js'), SRC = fs.readFileSync(FILE, 'utf8'), has = n => new RegExp(`(?:const|function) ${n}\\b|, ${n} = `).test(SRC);
const NAMES = ['cur', 'liveBase', 'trackPick', 'fracLeftRaw', 'socLeft', 'nvOf', 'winSettle', 'hoopsWin', 'sideDist', 'SOC_ADD', 'SA_KEY', 'goalCurve', ...['socShare', 'socCurve', 'socPlay', 'socMins', 'socWt', 'stateMult', 'RATE_K', 'projLive'].filter(has)].filter(has);
const S = load(NAMES, { settings: { minConf: 60, totalsHigh: false } }, { file: FILE });
const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] }, sv = o => Object.entries(o).map(([label, value]) => ({ label, value })), near = (x, y, e) => Number.isFinite(x) && Math.abs(x - y) <= e;
const G = (min, a = 0, h = 0, more = {}) => ({ id: 5, sport: 'soccer', status: 'inprogress', period: min > 45 && !more.first ? 2 : 1, periodName: min > 45 && !more.first ? 'H2' : 'H1', timeRemainingMinutes: Math.floor(min), timeRemainingSeconds: Math.round((min % 1) * 60), awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, ...more });
const rec = (away = 1.5, home = 1.0, more = {}) => ({ at: Date.now(), kind: 'pre', sport: 'soccer', names, label: 'ATA @ LEC', frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away, home }, period_points: [], team_picks: [], player_props: [] }, ...more });
const set = (g, r, box = null, team = null) => Object.assign(S.cur, { sport: 'soccer', key: 'soccer:5', watch: null, game: g, gameAt: Date.now(), data: r, preds: { pre: r }, liveBox: box, liveTeamBox: team, livePeriods: null });
const base = (g, r) => { set(g, r); return S.liveBase(r, g, {}); }, rest = (g, r) => { const B = base(g, r); return B ? B.ra + B.rh : NaN; };
const T = (market, pick, more = {}) => ({ market, pick, confidence: 70, team: 'game', counts: 'score', reason: 'r', against: 'a', ...more });

// ── 1. the share of a match's goals still to come, against ESPN's 3,283 matches of Real's leagues (written out here on their own)
const GOALS = [[60, 0.389], [70, 0.285], [75, 0.233], [80, 0.182], [85, 0.130], [90, 0.076]], CARDS = [[60, 0.529], [70, 0.412], [75, 0.353], [80, 0.287], [85, 0.216], [90, 0.139]];
const sh = (kd, m) => (set(G(m), rec()), S.socShare ? S.socShare(kd, G(m), 1, false).f : kd === 'goal' ? 1 - S.goalCurve(1 - S.fracLeftRaw(G(m), 'soccer')) : S.fracLeftRaw(G(m), 'soccer'));
check('goals still to come at 60\', 70\', 75\', 80\', 85\' and 90\': within a point in a hundred of what was measured (39, 28.5, 23, 18, 13 and 7.6 in 100)', GOALS.every(([m, w]) => near(sh('goal', m), w, 0.012)), GOALS.map(([m, w]) => `${m}' ${sh('goal', m).toFixed(3)} (${w})`).join(' · '));
check('cards still to come at the same minutes: within two (53, 41, 35, 29, 22 and 14 in 100) — half of them come after the hour', CARDS.every(([m, w]) => near(sh('card', m), w, 0.02)), CARDS.map(([m, w]) => `${m}' ${sh('card', m).toFixed(3)} (${w})`).join(' · '));

// ── 2. a pre-game reading of 1.5 – 1.0, level all the way
const R0 = rec(), line = []; for (let m = 0; m <= 90; m++) line.push([m, rest(G(m, 0, 0, { id: 6 }), R0)]); // (its own game: the added time is estimated once a minute and game)
check('…so 1.5 – 1.0 has 0.95 to 1.1 goals left at 60\', 0.44 to 0.56 at 80\' (0.83 and 0.28 by the older clock), and some at 90\' still', line[60][1] > 0.95 && line[60][1] < 1.1 && line[80][1] > 0.44 && line[80][1] < 0.56 && line[90][1] > 0.12, [60, 80, 90].map(m => line[m][1].toFixed(2)).join(' / '));
const steps = line.slice(1).map(([m, v], i) => [m, line[i][1] - v]);
check('it only runs down, a little every minute — no step at 80\' (the added time used to come in only from there), none at the half', steps.every(([m, d]) => d > 0 && d < (m === 46 ? 0.11 /* (the 1st half's added time, played while Real's clock says 45) */ : 0.035)), steps.filter(([, d]) => !(d > 0 && d < 0.035)).map(([m, d]) => `${m}': ${d.toFixed(3)}`).join(' '));
{ const q = [0, 1, 2, 3].map(i => rest(G(90 + i), R0));
  check('…and on through the added time (90\', 91\', 92\', 93\' on Real\'s clock): never up', q.every((v, i) => !i || v <= q[i - 1] + 1e-9) && q[0] > 0, q.map(v => v.toFixed(3)).join(' / ')); }
check('half-time and the 2nd half\'s first second are the same place', near(rest(G(45, 0, 0, { period: 1, periodName: 'Half' }), R0), rest(G(45.02, 0, 0, { period: 2, periodName: 'H2' }), R0), 0.02), [rest(G(45, 0, 0, { period: 1, periodName: 'Half' }), R0), rest(G(45.02, 0, 0, { period: 2, periodName: 'H2' }), R0)].map(v => v.toFixed(3)).join(' / '));

// ── 3. a reading's own moment
{ const g = G(60, 1, 0), r = rec(2.1, 0.6, { kind: 'live', live: { away: 1, home: 0, pnum: 2, period: 'H2' }, frac: +S.fracLeftRaw(g, 'soccer').toFixed(3), fracRaw: +S.fracLeftRaw(g, 'soccer').toFixed(4) }), B = base(g, r), B2 = base(G(75, 1, 0), r);
  check('an in-game reading at its own moment keeps its own numbers to the digit (2.1 – 0.6 at 1-0: 1.1 and 0.6 still to come)', B && near(B.ra, 1.1, 0.004) && near(B.rh, 0.6, 0.004), B && [B.ra, B.rh]);
  check('…and a quarter-hour on it has what the clock leaves of them: about six tenths', B2 && near((B2.ra + B2.rh) / 1.7, 0.233 / 0.389, 0.05), B2 && ((B2.ra + B2.rh) / 1.7).toFixed(3)); }

// ── 4. what the score does, by the minutes left
{ const q = (d, left) => (d > 0 ? S.stateMult(1, 0, left) : S.stateMult(0, 1, left)) / S.stateMult(0, 0, left), v = S.stateMult ? [q(1, 14), q(-1, 14), q(1, 80), q(-1, 80)] : [];
  check('with 14 minutes of play left a side one goal up scores a quarter less than at a level score, the side behind a little more — early in the match far less of both', v[0] < 0.78 && v[0] > 0.68 && v[1] > 1.05 && v[1] < 1.15 && v[2] > 0.88 && v[3] < 1.05, v.map(x => x.toFixed(2)).join(' / ')); }

// ── 5. how sure
{ const g = G(60, 1, 0), B = base(g, rec()), sz = B && B.szA != null ? B.szA + B.szH : NaN;
  check('in play the rest is priced as a rate off by a quarter (size 16), not by half (4): the goals to come miss like plain chance', near(sz, 16, 0.01), sz);
  const st = (set(g, rec()), S.trackPick(T('Total Goals', 'Under 2.5'), false, rec(), g, null)), lam = B.ra + B.rh, pois = Math.exp(-lam) * (1 + lam);
  check('…"Under 2.5" at 1-0 after an hour: within two points of plain chance at that rate', st && near(st.p, pois, 0.025), st && [st.p.toFixed(3), pois.toFixed(3)]);
  const k = G(0.02), B0 = base(k, rec()); check('before the game nothing moved: the reading\'s own total, with the spread it had (size 10)', B0 && near(B0.ra + B0.rh, 2.5, 0.01) && near(B0.szA + B0.szH, 10, 0.01), B0 && [B0.ra + B0.rh, B0.szA + B0.szH]); }

// ── 6. the stretches add up, cards and shots by their own minutes
if (S.hoopsWin && S.socPlay) {
  const g = G(60, 1, 0), s = Math.round(S.socPlay(g) * 60);
  const first = S.hoopsWin('soccer', 'goal', 1, 0, s, s - 600), last = 1 - S.hoopsWin('soccer', 'goal', 1, 0, s, 600), cl = 1 - S.hoopsWin('soccer', 'card', 1, 0, s, 600);
  check('the next ten minutes\' share of the goals to come: about a quarter at 60\' (the last ten, added time and all, about a third; of the cards more)', first > 0.24 && first < 0.31 && last > first && cl > last, [first, last, cl].map(v => v.toFixed(3)).join(' / '));
} else check('time windows on soccer\'s own clock', false);
{ const team = [{ teamId: 1, statValues: sv({ yellow: 1, red: 0, chance: 8, cor: 4 }) }, { teamId: 2, statValues: sv({ yellow: 1, red: 0, chance: 6, cor: 2 }) }], r = rec(), g = G(60, 1, 0), t = (mk, pk, c, p) => T(mk, pk, { counts: c, projection: p });
  r.pred.team_stats = [{ stat: 'cards', away: 2, home: 2 }, { stat: 'corners', away: 5, home: 5 }]; set(g, r, null, team);
  const c = S.trackPick(t('Total Cards', 'Under 4.5', 'cards', 4), false, r, g, null), k = S.trackPick(t('Total Corners', 'Over 9.5', 'corners', 10), false, r, g, null);
  check('4 cards projected, 2 shown at 60\': about 2.1 more to come (1.3 by the minutes alone); 10 corners: about 3.9 more (3.3)', c?.nums && near(+c.nums.more, 4 * 0.529, 0.12) && k?.nums && near(+k.nums.more, 10 * 0.386, 0.25), [c?.nums?.more, k?.nums?.more]);
  const box = [{ teamId: 1, playerId: 7, player: { firstName: 'Gianluca', lastName: 'Scamacca' }, started: true, statValues: sv({ min: 80, chance: 2, goal: 0 }) }], g8 = G(80, 1, 0), P = { player: 'Gianluca Scamacca', market: 'Shots', line: '2.5', pick: 'over', projection: 3, confidence: 55, reason: 'r' }; set(g8, r, box, team);
  const p = S.trackPick(P, true, r, g8, box); check('a player with 3 shots projected, on at 80\': about 0.5 more (0.33 by the minutes alone)', p?.nums && near(+p.nums.more, 3 * 0.175, 0.07), p?.nums?.more);
  const v = p && S.nvOf ? S.nvOf(p.nums, P, true, r) : null; check('…and his "Needs 1" is held against that: about 1.9 × normal, not 3', v && near(v.x, 1 / (3 * 0.175), 0.3) && near(v.need / v.left / v.rate, v.x, 1e-6), v && [v.x, v.need / v.left / v.rate]);
  const lu = team.map((x, i) => ({ ...x, lineup: i ? {} : { 1: 7 }, bench: [], subMinutes: {} })); set(g8, r, box, lu); r.pred.player_projections = [{ player: 'Gianluca Scamacca', stat: 'min', value: 90 }];
  const p2 = S.trackPick(P, true, r, g8, box), v2 = p2 && S.nvOf ? S.nvOf(p2.nums, P, true, r) : null; check('…the same by his own minutes where the line-ups give them', v2 && near(+p2.nums.more, +p.nums.more, 0.02) && near(v2.x, v.x, 0.05), v2 && [p2.nums.mlBy, p2.nums.more, v2.x]); }

// ── 7. the added time's own record starts afresh (the average half's moved from 2 and 4 to 3 and 6), and nothing is asked of anyone
check('a league\'s measured added time is kept under a new name: measured against the old averages it would count twice', S.SA_KEY !== 'socadd2' && S.SA_KEY !== 'socadd' && S.SOC_ADD.join() === '3,6', [S.SA_KEY, S.SOC_ADD.join()]);
{ const i = SRC.indexOf("  /* Soccer's clock"), j = SRC.indexOf('  const RATE_K = '), blk = i > 0 && j > i ? SRC.slice(i, j) : ''; check('the clock is constants: no read, no request, nothing stored in it', blk.length > 2000 && !/realGet|bgGet|GM_|gs\(|askClaude|fetch\(|note\(/.test(blk), blk.length); }
done();
