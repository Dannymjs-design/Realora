// 1.70.1 (w2) — the soccer watch of Dec 18 2026 (LAZ @ FRO 6-2, SVW @ FCB 0-2, INT @ LEC 5-1, SHU @ WBA 0-2, and a games list of the
// four with CIN @ ALA), watched on 1.70.0 through the panel, and what it found on screen:
//   1  "about 8' added (this half: 6 goals, 10 sub stops, 5 cards)" in a 2nd half of 6 substitution stops: Real's `subMinutes` is the
//      whole game's — both sides' players, the same map in each side's box —, and saCounts keyed each change by the box it came in, so
//      every stop was counted under both sides (all four games' 2nd halves said twice their stops)
//   2  Real's own added time ignored: the game's `context` carried the fourth official's board — "+3" (SVW @ FCB's 1st half, at 45+2'),
//      "+1" and "+3" (INT @ LEC's halves), "+5" (SHU @ WBA's 2nd, from 90') — while the tiles said "about 1'", "about 2'", "about 6'",
//      "about 6'" and counted the time left from that estimate (socAddOf, socLeft, socAddTxt, saWhyTxt)
//   3  📈's "SOT -0.0 (±0.4, 24)" and "H1 total -0.0 (miss ±0.6, 4)" — a small negative mean printed as minus zero, in the lines the
//      next reading is told too (projLines, tableLines)
// Its review (4–9): the board is the least the half adds — play ran past it in every half watched (INT @ LEC "+3" to 90'+4', SHU @ WBA
// "+5" to 90'+6', SVW @ FCB "+3" to 45'+4', INT @ LEC "+1" to 45'+1'), so the time left sat on the quarter-minute floor while play went
// on (4); the league's measure had been fitted to the double count and is begun afresh under 'socadd2' (5); the board reached a reading's
// own moment and what Claude is told (nhlQuiet, noNote, the briefing — 6) and made-up games (the stop point, the path chart — 7); "-0.0"
// in learnBlock and recordHtml (8); a change with no minute claimed its player, and a player of no known side was counted under both (9).
// Made-up boxes and games in Real's shapes (LAZ @ FRO's changes: 48', 65', 76' for one side, 56', 67', 76' for the other). Display and the
// clock only: no request, no Claude call, nothing new to Claude but the sign of a zero.
//   node tests/v1701w2_unit.js   (RP_FILE=<another copy of the script> runs it on that copy: on 0105315 every check but the "(guard)"
//   ones fails, on c3edc43 every check of 4–9 and the board checks of 2 that its review changed; a name the copy lacks makes its checks
//   fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n)), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

const A = 1347179, H = 1347965;
const gm = (id, per, min, sec, a, h, more = {}) => ({ id, sport: 'soccer', status: 'inprogress', isClosed: false, period: per, periodName: per === 2 ? 'H2' : 'H1', timeRemainingMinutes: min, timeRemainingSeconds: sec,
  awayTeamScore: a, homeTeamScore: h, awayTeamId: A, homeTeamId: H, conference: 'Serie A', context: '', ...more });
// Real's team boxes: the lineup's slots and the bench each carry the player's teamId; `subMinutes` is the game's — the same map in both
const pl = (id, tid, x = {}) => ({ id, sport: 'soccer', teamId: tid, firstName: `P${id}`, lastName: `L${id}`, displayName: `P. L${id}`, ...x });
const SUBS = { // player id → his change (LAZ @ FRO's minutes): away 48' ×2, 65' ×2, 76'; home 56' ×2, 67' ×2, 76'
  101: { subOffMinute: "48'" }, 102: { subOffMinute: "48'" }, 103: { subOffMinute: "65'" }, 104: { subOffMinute: "65'" }, 105: { subOffMinute: "76'" },
  151: { subOnMinute: "48'" }, 152: { subOnMinute: "48'" }, 153: { subOnMinute: "65'" }, 154: { subOnMinute: "65'" }, 155: { subOnMinute: "76'" },
  201: { subOffMinute: "56'" }, 202: { subOffMinute: "56'" }, 203: { subOffMinute: "67'" }, 204: { subOffMinute: "67'" }, 205: { subOffMinute: "76'" },
  251: { subOnMinute: "56'" }, 252: { subOnMinute: "56'" }, 253: { subOnMinute: "67'" }, 254: { subOnMinute: "67'" }, 255: { subOnMinute: "76'" } };
const side = (tid, base) => {
  const lineup = {}; for (let s = 1; s <= 11; s++) { const id = base + s; lineup[s] = pl(id, tid, SUBS[id]?.subOffMinute ? { subOffMinute: SUBS[id].subOffMinute } : {}); }
  const bench = [51, 52, 53, 54, 55, 56, 57].map(k => pl(base + k, tid, SUBS[base + k]?.subOnMinute ? { subOnMinute: SUBS[base + k].subOnMinute } : {}));
  return { id: 9000 + tid, teamId: tid, sport: 'soccer', statValues: [], lineup, formationUsed: '433', bench, subMinutes: JSON.parse(JSON.stringify(SUBS)) };
};
const TB = () => [side(A, 100), side(H, 200)];
const pb = (tid, yel) => ({ playerId: tid * 10, teamId: tid, statValues: [{ label: 'yellow', value: String(yel) }, { label: 'red', value: '0' }] });
const NAMES = ['cur', 'saCounts', 'socAddOf', 'socAddBase', 'socLeft', 'socAddTxt', 'saWhyTxt', 'saBoard', 'projLines', 'tableLines', 'fracLeft', 'nhlQuiet', 'liveBase', 'trackPick', 'spGameAt', 'saObs', 'saFactor', 'saRecHtml', 'planLine'];
const S = load(NAMES);
const onScreen = (g, tb, box = [pb(A, 1), pb(H, 1)]) => Object.assign(S.cur, { sport: 'soccer', game: g, key: `soccer:${g.id}`, gameId: g.id, watch: { sport: 'soccer', id: g.id }, liveTeamBox: tb, liveBox: box,
  livePeriods: [{ label: '1st', sequence: 1, awayTeamScore: 2, homeTeamScore: 0 }], liveInjuries: [], boxAt: Date.now() });
const sOf = (g, tb, i) => { onScreen(g, tb); return S.saCounts(g, i).s; };

// ── 1. the substitution stops: one a side and a minute, whichever box lists the change ──
T('1a. LAZ @ FRO\'s 2nd half: 6 substitution stops (three a side), not 10 — Real\'s game-wide subMinutes in both boxes counted once', () => { const s = sOf(gm(61670, 2, 88, 0, 6, 2), TB(), 1); return [s === 6, s]; });
T('1b. the tile\'s words at 88\': "6 sub stops"', () => { const g = gm(61671, 2, 88, 0, 6, 2); onScreen(g, TB()); const w = S.saWhyTxt(g); return [/\b6 sub stops\b/.test(w) && !/\b10 sub stops\b/.test(w), w]; });
T('1c. and the added time it counts is the estimate of 6 stops — under what 10 gave', () => {
  const g = gm(61672, 2, 85, 0, 6, 2); onScreen(g, TB()); const v6 = S.socAddBase(g, 1, 85);
  const twice = TB().map((t, k) => ({ ...t, subMinutes: Object.fromEntries(Object.entries(SUBS).map(([id, x]) => [`${k}${id}`, x])) })); // (ten stops as the old count had them: each change under both sides)
  const g2 = gm(61673, 2, 85, 0, 6, 2); onScreen(g2, twice); const v10 = S.socAddBase(g2, 1, 85);
  return [v6 < v10 - 1, { v6, v10 }]; });
T('(guard) boxes that list only their own changes, with no teamId on the bench (1.63.11\'s shape): each side\'s own, the break\'s left out', () => {
  const tb = (tid, mins) => ({ teamId: tid, lineup: { 1: { id: tid * 100 } }, subMinutes: {}, bench: mins.map((m, i) => ({ id: tid * 100 + i + 1, subOnMinute: m })) });
  const s = sOf(gm(61674, 2, 80, 0, 1, 1), [tb(1, ["56'", "64'", "64'", "75'"]), tb(2, ["46'", "60'", "71'", "78'"])], 1); return [s === 6, s]; });
T('1d. a 1st-half change is one stop of the 1st half, a change at the break neither half\'s', () => {
  const sub = { 101: { subOffMinute: "31'" }, 151: { subOnMinute: "31'" }, 201: { subOffMinute: "45'" }, 251: { subOnMinute: "45'" }, 202: { subOffMinute: "46'" }, 252: { subOnMinute: "46'" } };
  const tb = TB().map(t => ({ ...t, subMinutes: sub, bench: t.bench.map(b => { const x = { ...b }; delete x.subOnMinute; if (sub[b.id]) x.subOnMinute = sub[b.id].subOnMinute; return x; }) }));
  const s1 = sOf(gm(61675, 1, 40, 0, 0, 0), tb, 0), s2 = sOf(gm(61676, 2, 60, 0, 0, 0), tb, 1); return [s1 === 1 && s2 === 0, { s1, s2 }]; });

// ── 2. Real's board: the game's context "+N" in a half's end is that half's added time ──
// (the review: the board is the least the half adds — 5 and what play runs past it, 1.25 to start: 6.25)
T('2a. SHU @ WBA at 90:00 with "+5": the added time is the board and what play runs past it (6.25), the time left 6.25 minutes', () => { const g = gm(100000604, 2, 90, 0, 0, 2, { context: '+5' }); onScreen(g, TB()); const a = S.socAddOf(g, 1), l = S.socLeft(g); return [Math.abs(a - 6.25) < 1e-9 && Math.abs(l - 6.25) < 1e-9, { a, l }]; });
T('2b. at 90+4\' with "+5": 2.25 minutes left', () => { const g = gm(100000605, 2, 90, 4, 0, 2, { context: '+5' }); onScreen(g, TB()); const l = S.socLeft(g); return [Math.abs(l - 2.25) < 1e-9, l]; });
T('2c. SVW @ FCB\'s 1st half at 45+2\' with "+3": the 1st half\'s added time is 4.25', () => { const g = gm(60259, 1, 45, 2, 0, 1, { context: '+3' }); onScreen(g, TB()); const a = S.socAddOf(g, 0); return [Math.abs(a - 4.25) < 1e-9, a]; });
T('2d. the tiles say it as Real\'s, and what the time left counts: "+5\' on Real\'s board (play runs past it: about 6\')", with no breakdown of an estimate beside it', () => {
  const g = gm(100000606, 2, 90, 2, 0, 2, { context: '+5' }); onScreen(g, TB()); const t = S.socAddTxt(g), w = S.saWhyTxt(g); return [t === "+5' on Real's board (play runs past it: about 6')" && w === '', { t, w }]; });
T('2e. a board seen in the 88th minute already counts (Real can post it before 90:00): 4 and what runs past it', () => { const g = gm(100000607, 2, 88, 30, 0, 2, { context: '+4' }); onScreen(g, TB()); const a = S.socAddOf(g, 1); return [Math.abs(a - 5.25) < 1e-9, a]; });
{
  const est = (more, per = 2, mm = 90, ss = 0, i = 1) => { const g = gm(61680 + Math.floor(Math.random() * 1e6), per, mm, ss, 1, 1, more); onScreen(g, TB()); return S.socAddOf(g, i); };
  T('(guard) "Agg 2-1" is no board: the estimate, as with no context', () => { const a = est({ context: 'Agg 2-1' }), b = est({ context: '' }); return [Math.abs(a - b) < 1e-9, { a, b }]; });
  T('(guard) a "+3" left on the 2nd half at 48\' is no board: the estimate', () => { const a = est({ context: '+3' }, 2, 48, 0), b = est({ context: '' }, 2, 48, 0); return [Math.abs(a - b) < 1e-9, { a, b }]; });
  T('(guard) a "+3" at 80\' is no board: the estimate', () => { const a = est({ context: '+3' }, 2, 80, 0), b = est({ context: '' }, 2, 80, 0); return [Math.abs(a - b) < 1e-9, { a, b }]; });
  T('(guard) the 1st half\'s board never sets the 2nd half\'s added time', () => { const a = est({ context: '+3' }, 1, 45, 1, 1), b = est({ context: '' }, 1, 45, 1, 1); return [Math.abs(a - b) < 1e-9, { a, b }]; });
  T('(guard) with no board the tiles still say the estimate ("about N\' added")', () => { const g = gm(61690, 2, 88, 0, 1, 1); onScreen(g, TB()); const t = S.socAddTxt(g); return [/^about \d+' added$/.test(t), t]; });
  T('(guard) the league\'s measure learns from the estimate, never from the board (socAddBase reads no context)', () => {
    const g = gm(61691, 2, 90, 0, 1, 1, { context: '+9' }); onScreen(g, TB()); const a = S.socAddBase(g, 1, 90); const g2 = { ...g, context: '' }; const b = S.socAddBase(g2, 1, 90); return [Math.abs(a - b) < 1e-9 && a !== 9, { a, b }]; });
}

// ── 3. the learner's lines: a small negative mean is +0.0, never "-0.0" ──
T('3a. 📈 and the next reading: "SOT +0.0 (±0.4, 24)", never "SOT -0.0"', () => {
  const L = { projErr: { pre: { SOT: { n: 24, sum: -0.5, abs: 9.6, rn: 24, in: 24 }, MIN: { n: 24, sum: 220.8, abs: 489.6, rn: 0, in: 0 } }, games: { pre: 1 } } };
  const r = S.projLines(L, 1).pre; return [r && /SOT \+0\.0 \(±0\.4, 24\)/.test(r.short) && /SOT \+0\.0 \(miss by/.test(r.text) && !/-0\.0/.test(r.short + r.text) && /MIN \+9\.2/.test(r.short), r && r.short]; });
T('3b. "H1 total +0.0 (miss ±0.6, 4)", never "-0.0"; a real negative mean keeps its sign', () => {
  const L = { partErr: { pre: { H1: { n: 4, tot: -0.1, mar: 0.4, totA: 2.4, marA: 1 }, H2: { n: 4, tot: -4, mar: -0.1, totA: 6.4, marA: 1 } } } };
  const r = S.tableLines(L).find(x => /Score by part/.test(x.short)); return [r && /H1 total \+0\.0 \(miss ±0\.6, 4\)/.test(r.short) && /H2 total -1\.0/.test(r.short) && !/-0\.0/.test(r.short + r.text), r && r.short]; });

// ── 4. (review, IMPORTANT 1) the board is the least the half adds: play goes on past it, and the time left never sits on the floor for it ──
T('4a. INT @ LEC\'s 2nd half, "+3" at 90+3\' (Real ended it at 90+4\'): 1.25 minutes left — not the quarter-minute floor', () => { const g = gm(61668, 2, 90, 3, 5, 1, { context: '+3' }); onScreen(g, TB()); const l = S.socLeft(g); return [Math.abs(l - 1.25) < 1e-9, l]; });
T('4b. …at 90+4\' still half a minute (play runs past the board): never the quarter-minute floor while Real has not ended the half', () => {
  const g = gm(61669, 2, 90, 4, 5, 1, { context: '+3' }), g2 = gm(61669, 2, 90, 9, 5, 1, { context: '+3' }); onScreen(g, TB()); const l = S.socLeft(g); onScreen(g2, TB()); const l2 = S.socLeft(g2); return [Math.abs(l - 0.5) < 1e-9 && Math.abs(l2 - 0.5) < 1e-9, { l, l2 }]; });
T('4c. SHU @ WBA, "+5", at 90+5\' and 90+6\' (Real ended it at 90+6\'): 1.25 and 0.5 minutes left', () => {
  const at = ss => { const g = gm(100000608, 2, 90, ss, 0, 2, { context: '+5' }); onScreen(g, TB()); return S.socLeft(g); }; const a = at(5), b = at(6); return [Math.abs(a - 1.25) < 1e-9 && Math.abs(b - 0.5) < 1e-9, { a, b }]; });
T('(guard) with no board the floor is the quarter minute, as before', () => { const g = gm(61692, 2, 90, 12, 1, 1); onScreen(g, TB()); const l = S.socLeft(g); return [Math.abs(l - 0.25) < 1e-9, l]; });
T('4d. Wait for the drop\'s timeline keeps the same half minute past Real\'s board (planLine)', () => {
  if (!S.planLine) return [false, 'no planLine']; const g = gm(61693, 2, 90, 6, 1, 1, { context: '+3' }); onScreen(g, TB()); const L = S.planLine(g, null); return [L && Math.abs(L.A2 - 6.5) < 1e-9, L && L.A2]; });
{
  const T0 = 1.8e12;
  const watch = (St, id, ctx, last, lg = 'Serie A', i = 1) => { const per = i ? 2 : 1, end = i ? 90 : 45; const g = gm(id, per, end, 0, 1, 1, { context: ctx, conference: lg }); Object.assign(St.cur, { sport: 'soccer', game: g, key: `soccer:${id}`, gameId: id, liveTeamBox: TB(), liveBox: [pb(A, 1), pb(H, 1)], livePeriods: [], liveInjuries: [], boxAt: Date.now() }); St.saObs(g, T0); St.saObs({ ...g, timeRemainingSeconds: last }, T0 + 30000);
    St.saObs(i ? { ...g, timeRemainingSeconds: last, status: 'closed', isClosed: true } : { ...g, period: 2, periodName: 'H2', timeRemainingMinutes: 45, timeRemainingSeconds: 0 }, T0 + 60000); };
  T('4e. a half watched past Real\'s board is kept: how far play ran past it (INT @ LEC: "+3", last shown 90+4\' → 1.5), in the new measure only — sums only', () => {
    const store = {}, St = load(NAMES, store); watch(St, 71001, '+3', 4); const v = store.socadd2, ob = v && v.ob; return [!!ob && JSON.stringify(ob.all) === '[1.5,1]' && JSON.stringify(ob.lg['Serie A']) === '[1.5,1]' && store.socadd === undefined && Object.keys(ob).sort().join() === 'all,lg', { v, old: store.socadd }]; });
  T('4f. …and a competition whose halves run long past the board is given more: six halves 3.5 past "+3" — its "+3" now well over 4.25', () => {
    const store = {}, St = load(NAMES, store); for (let k = 0; k < 6; k++) watch(St, 71100 + k, '+3', 6, 'Serie B');
    const g = gm(71200, 2, 90, 0, 1, 1, { context: '+3', conference: 'Serie B' }); St.cur.sport = 'soccer'; Object.assign(St.cur, { game: g, liveTeamBox: TB(), liveBox: [], boxAt: Date.now() }); const a = St.socAddOf(g, 1);
    const g2 = gm(71201, 2, 90, 0, 1, 1, { context: '+3', conference: 'Serie C' }); St.cur.game = g2; const b = St.socAddOf(g2, 1);
    return [a > 5.3 && a < 6 && b > 4.25 && b < a, { a, b, ob: store.socadd2 && store.socadd2.ob }]; });
  T('(guard) a half with no board measures nothing past one (the estimate\'s own measure as before)', () => { const store = {}, St = load(NAMES, store); watch(St, 71002, '', 4); const v = store.socadd2; return [!!v && !v.ob && v.all && v.all[2] === 1, v]; });
}

// ── 5. (review, IMPORTANT 2) the league's measure begun afresh: 'socadd' was fitted to the double-counted estimate ──
{
  const OLD = { socadd: { v: 1, all: [27, 37.2, 6], lg: { 'Serie A': [27, 37.2, 6] }, seen: [] } };
  T('5a. a measure kept under the old key (six halves fitted to the doubled count: ×0.79) is never read: the estimate stands (×1)', () => { const St = load(NAMES, JSON.parse(JSON.stringify(OLD))); const f = St.saFactor('Serie A'); return [Math.abs(f - 1) < 1e-9, f]; });
  T('5b. …a half measured now is kept under socadd2, never the old key', () => {
    const store = JSON.parse(JSON.stringify(OLD)), St = load(NAMES, store); const g = gm(72001, 2, 90, 0, 1, 1); Object.assign(St.cur, { sport: 'soccer', game: g, key: 'soccer:72001', gameId: g.id, liveTeamBox: TB(), liveBox: [pb(A, 1), pb(H, 1)], livePeriods: [], liveInjuries: [], boxAt: Date.now() });
    St.saObs(g, 1.8e12); St.saObs({ ...g, timeRemainingSeconds: 4 }, 1.8e12 + 30000); St.saObs({ ...g, timeRemainingSeconds: 4, status: 'closed', isClosed: true }, 1.8e12 + 60000);
    return [store.socadd2 && store.socadd2.all[2] === 1 && JSON.stringify(store.socadd) === JSON.stringify(OLD.socadd), { n: store.socadd2, old: store.socadd }]; });
  T('5c. 📈 shows none of the old key\'s halves', () => { const St = load(NAMES, JSON.parse(JSON.stringify({ socadd: { v: 1, all: [66, 55, 14], lg: { 'Premier League': [36, 30, 8] }, seen: [] } }))); const h = St.saRecHtml('soccer'); return [h === '', h]; });
  T('5d. …and the new measure\'s board line once three halves are kept: "past Real\'s board: 1.5\' on average (3 halves)"', () => {
    const St = load(NAMES, { socadd2: { v: 1, all: [0, 0, 0], lg: {}, seen: [], ob: { all: [4.5, 3], lg: { 'Serie A': [4.5, 3] } } } }); const h = (St.saRecHtml('soccer') || '').replace(/<[^>]+>/g, ''); return [/past Real's board: 1\.5' on average \(3 halves\) — now adds 1\.3'/.test(h), h]; });
}

// ── 6. (review, nit 1) never at a reading's own moment, nor for what Claude is told, nor in the drift trigger's price ──
{
  const g = gm(100000609, 2, 90, 4, 0, 2, { context: '+5' });
  T('6a. inside nhlQuiet (run()\'s lend / lendMoment) the time left is the estimate\'s, not the board\'s', () => {
    onScreen(g, TB()); const q = S.nhlQuiet(() => S.fracLeft(g, 'soccer')), b = S.fracLeft(g, 'soccer'), e = S.fracLeft({ ...g, context: '' }, 'soccer'); return [Math.abs(q - e) < 1e-12 && Math.abs(b - e) > 0.005, { q, b, e }]; });
  const rec = { sport: 'soccer', at: 1, frac: 0.5, fracRaw: 0.5, pred: { projected_points: { away: 0.6, home: 2.6 }, team_picks: [], player_props: [] }, names: { a: ['SHU'], h: ['WBA'] }, live: { away: 0, home: 1, period: 'H1', pnum: 1 } };
  T('6b. the tracker\'s base: the board in the price shown, never with noNote (a reading\'s moment) or noEn (the drift trigger\'s price)', () => {
    onScreen(g, TB()); const on = S.liveBase(rec, g), nn = S.liveBase(rec, g, { noNote: true }), ne = S.liveBase(rec, g, { noEn: true }), off = S.liveBase(rec, { ...g, context: '' });
    return [on && nn && ne && off && Math.abs(nn.fNow - off.fNow) < 1e-12 && Math.abs(ne.fNow - off.fNow) < 1e-12 && on.fNow > off.fNow + 0.005 && on.sb === 1 && !nn.sb, { on: on && on.fNow, nn: nn && nn.fNow, ne: ne && ne.fNow, off: off && off.fNow }]; });
  T('6c. a line the board moves is marked for the drift trigger (`en`: priced again without it)', () => {
    onScreen(g, TB()); const t = { market: 'Total Goals', pick: 'Under 2.5', confidence: 80, team: 'game', counts: 'score' }; const st = S.trackPick(t, false, rec, g, null), st0 = S.trackPick(t, false, rec, { ...g, context: '' }, null);
    return [st && !st.done && st.en === true && st0 && !st0.en, { st: st && { p: st.p, en: st.en }, st0: st0 && { p: st0.p, en: st0.en } }]; });
  T('6d. what Claude is told reads no board: every step of a reading (asBg — the briefing, its pre-game copy, the steps after Claude), askClaude\'s share and the reading\'s saved moment are each quiet (saQuiet)', () => {
    const ok = /const asBg = fn => withDiag\(whereNow\(\), \(\) => saQuiet\(fn\)\);/.test(SRC) && /await stepSlices\(asBg, function\* \(\) \{ \/\/ \(1\.61: the briefing in slices too\)/.test(SRC) && /return stepSlices\(asBg, function\* \(\) \{/.test(SRC) && /: saQuiet\(\(\) => fracLeft\(g0, sport\)\);/.test(SRC)
      && /const frac = saQuiet\(\(\) => fracLeft\(now, target\.sport/.test(SRC) && /\+saQuiet\(\(\) => fracLeftRaw\(now, sport\)\)\.toFixed\(4\)/.test(SRC); return [ok, ok]; });
}

// ── 7. (review, nit 2) a made-up game never takes the board on screen ──
{
  T('7a. the stop point\'s / path chart\'s made-up 1st-half 44\' from SHU @ WBA\'s 2nd half with "+5": the 1st half\'s estimate, not 5', () => {
    const g = gm(100000610, 2, 90, 4, 0, 2, { context: '+5' }); onScreen(g, TB()); const gx = S.spGameAt(g, 'soccer', 44, 0, 1); const a = S.socAddOf(gx, 0), e = S.socAddOf({ ...gx, context: '' }, 0); return [gx.madeUp && Math.abs(a - e) < 1e-9, { a, e }]; });
  T('7b. a made-up 2nd-half 88.5\' from SVW @ FCB\'s 1st half with "+3": the 2nd half\'s estimate, not 3', () => {
    const g = gm(60260, 1, 45, 2, 0, 1, { context: '+3' }); onScreen(g, TB()); const gx = S.spGameAt(g, 'soccer', 88.5, 0, 1); const a = S.socAddOf(gx, 1), e = S.socAddOf({ ...gx, context: '' }, 1); return [Math.abs(a - e) < 1e-9, { a, e }]; });
  T('7c. a made-up game (madeUp, Wait for the drop\'s stw) at 90:00 with "+5": the estimate', () => {
    const g = gm(100000611, 2, 90, 0, 0, 2, { context: '+5' }); onScreen(g, TB()); const a = S.socAddOf({ ...g, madeUp: true }, 1), b = S.socAddOf({ ...g, madeUp: true, stw: 1 }, 1), e = S.socAddOf({ ...g, context: '' }, 1); return [Math.abs(a - e) < 1e-9 && Math.abs(b - e) < 1e-9, { a, b, e }]; });
}

// ── 8. (review, nit 3) "-0.0" in the learner's lines Claude is told (learnBlock) and on 📈 (recordHtml) ──
{
  const L0 = { games: 4, rec: { total: { w: 3, l: 1, p: 0 } }, calib: {}, calibScript: {}, risk: { misses: 0, yes: 0, partly: 0, no: 0 }, playbook: [], calibV: 2,
    statErr: { SOT: { n: 5, sum: -0.1, abs: 2 } }, score: { pre: { n: 4, totB: -0.1, tot: 4, marB: -0.12, mar: 4 } } };
  const X = load(['learnBlock', 'recordHtml'], { 'learn:soccer': L0, settings: { minConf: 60, learn: true } });
  T('8a. learnBlock: "SOT +0.0 avg", "total off by +0.0", "home margin off by +0.0" — never "-0.0"', () => { const b = X.learnBlock('soccer'); return [/SOT \+0\.0 avg/.test(b) && /total off by \+0\.0/.test(b) && /home margin off by \+0\.0/.test(b) && !/-0\.0/.test(b), b.slice(0, 900)]; });
  T('8b. 📈: "Score misses before the game (4): total +0.0 avg" and the bias "SOT +0.0" — never "-0.0"', () => { const h = X.recordHtml().replace(/<[^>]+>/g, ' '); return [/total \+0\.0 avg/.test(h) && /SOT \+0\.0/.test(h) && !/-0\.0/.test(h), (h.match(/Score misses[^·]*|Projection bias[^\n]{0,80}/g) || []).join(' | ')]; });
}

// ── 9. (review, nits 4–6) the substitution stops: a minute claims, a player of no known side once ──
{
  T('9a. a bench entry with no minute in the first box claims nothing: the second box\'s minute for that player is a stop', () => {
    const tb = TB(); tb[0].subMinutes = {}; tb[0].bench = tb[0].bench.map(b => { const x = { ...b }; delete x.subOnMinute; return x; }); // (the first box's own map not up yet, its bench with no minutes; the second box's map the game's)
    tb[1].subMinutes = Object.fromEntries(Object.entries(tb[1].subMinutes).filter(([id, x]) => !(+id < 200 && x.subOffMinute))); // (…and in it the first side's changes by who came on only: its stops stand on those minutes alone)
    const s = sOf(gm(73001, 2, 88, 0, 1, 1), tb, 1); return [s === 6, s]; });
  T('9b. a player in neither side\'s line-up, bench nor player box, listed in both boxes\' map: one stop at a minute of his own, none at a minute a side already stopped at', () => {
    const extra = { 991: { subOnMinute: "70'" }, 992: { subOnMinute: "65'" } }, tb = TB().map(t => ({ ...t, subMinutes: { ...t.subMinutes, ...extra } }));
    const s = sOf(gm(73002, 2, 88, 0, 1, 1), tb, 1); return [s === 7, s]; });
  T('(guard, nit 4 decided) both sides changing at one minute (76\') stay two stops — one side\'s changes at a minute is a stop, as SA_AVG and SA_W are set', () => {
    const only76 = Object.fromEntries(Object.entries(SUBS).filter(([, x]) => (x.subOnMinute || x.subOffMinute) === "76'")); const tb = TB().map(t => ({ ...t, subMinutes: only76, bench: t.bench.map(b => { const x = { ...b }; delete x.subOnMinute; if (only76[b.id]) x.subOnMinute = only76[b.id].subOnMinute; return x; }) }));
    const s = sOf(gm(73003, 2, 88, 0, 1, 1), tb, 1); return [s === 2, s]; });
}
done();
