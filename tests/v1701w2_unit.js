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
// Its re-review (10–15): a reading made while the board was up kept its moment on the estimate's ruler while its card counted the board's,
// so k and soccerRest's share sat at 1 and its lines froze through added time (a reading at 90'+1 with "+6" held its Over at 14.5% to
// 90'+6 — 10); what Claude is told is Real's own status words ("+3" on the # GAME line, as before) but none of the board's arithmetic (11);
// a moment rebuilt from the game on screen at another half (scalpPlan's planned minute, boxThen's box) took today's board (12); the half's
// watch opened at the board's first sighting, freezing what was said before 90:00 (13); a board Real dropped from `context` mid added time
// was forgotten, and a 1st half's "+N" left standing into the 2nd half was taken for its board (14); askClaude's blend and brief() run
// whole read the board (15). Its last check (16, in 1.70.2): a board past the fade's minutes ("+12" in the 2nd half, "+6" in the 1st) blanked
// a card as "earlier than the reading" (A); a "+4" Real posted at 87' was set aside as a stale one for the whole half (B); a reading made
// past the estimate's end was put at the earliest moment of its floor — at 90'+3 with "+6", 1.5 minutes early, its card 0.73 of itself (C).
// Made-up boxes and games in Real's shapes (LAZ @ FRO's changes: 48', 65', 76' for one side, 56', 67', 76' for the other). Display and the
// clock only: no request, no Claude call, nothing new to Claude but the sign of a zero.
//   node tests/v1701w2_unit.js   (RP_FILE=<another copy of the script> runs it on that copy: on 0105315 every check but the "(guard)"
//   ones fails, on c3edc43 every check of 4–9 and the board checks of 2 that its review changed, on c9bda64 every check of 10–15 but three
//   "(guard)" ones (the last guard of 14, the half's memory, is new and fails there), on b03d06c every check of 16 but its one "(guard)";
//   a name the copy lacks makes its checks fail, never the file stop)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const KEY = (/SA_KEY = '(\w+)'/.exec(SRC) || [])[1] || 'socadd2'; // (the league's measure: begun afresh with soccer's own clock, whose estimate is another)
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
const NAMES = ['cur', 'saCounts', 'socAddOf', 'socAddBase', 'socLeft', 'socAddTxt', 'saWhyTxt', 'saBoard', 'projLines', 'tableLines', 'fracLeft', 'nhlQuiet', 'liveBase', 'trackPick', 'spGameAt', 'saObs', 'saFactor', 'saRecHtml', 'planLine', 'saQuiet', 'fracLeftRaw'];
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
  T('(guard) a half\'s board is that half\'s only: a "+3" read for the other half than the game\'s gives the estimate (a "+3" left standing into the next half: 14b)', () => { const a = est({ context: '+3' }, 1, 45, 1, 1), b = est({ context: '' }, 1, 45, 1, 1); return [Math.abs(a - b) < 1e-9, { a, b }]; });
  T('(guard) with no board the tiles still say the estimate ("about N\' added")', () => { const g = gm(61690, 2, 88, 0, 1, 1); onScreen(g, TB()); const t = S.socAddTxt(g); return [/^about \d+' added$/.test(t), t]; });
  T('(guard) the league\'s measure learns from the estimate, never from the board (socAddBase reads no context)', () => {
    const g = gm(61691, 2, 90, 0, 1, 1, { context: '+9' }); onScreen(g, TB()); const a = S.socAddBase(g, 1, 90); const g2 = { ...g, context: '' }; const b = S.socAddBase(g2, 1, 90); return [Math.abs(a - b) < 1e-9 && a !== 9, { a, b }]; });
}

// ── 3. the learner's lines: a small negative mean is +0.0, never "-0.0" ──
T('3a. 📈 and the next reading: "SOT +0.0 (±0.4, 24)", never "SOT -0.0"', () => {
  const L = { projErr: { pre: { SOT: { n: 24, sum: -0.5, abs: 9.6, rn: 24, in: 24 }, MIN: { n: 24, sum: 220.8, abs: 489.6, rn: 0, in: 0 } }, games: { pre: 1 } } };
  const r = S.projLines(L, 1).pre; return [r && /SOT \+0\.0 \(±0\.4, 24\)/.test(r.short) && !/-0\.0/.test(r.short + r.text) && !/SOT|MIN/.test(r.text) /* (feedback batch, Dec 28 2026: the next reading is told of a stat by learnBlock's own lines, past chance alone — v250_told_words_unit) */ && /MIN \+9\.2/.test(r.short), r && r.short]; });
T('3b. "H1 total +0.0 (miss ±0.6, 4)", never "-0.0"; a real negative mean keeps its sign', () => {
  const L = { partErr: { pre: { H1: { n: 4, tot: -0.1, mar: 0.4, totA: 2.4, marA: 1 }, H2: { n: 4, tot: -4, mar: -0.1, totA: 6.4, marA: 1 } } } };
  const r = S.tableLines(L).find(x => /Score by part/.test(x.short)); return [r && /H1 total \+0\.0 \(miss ±0\.6, 4\)/.test(r.short) && /H2 total -1\.0/.test(r.short) && !/-0\.0/.test(r.short) && !r.text, r && r.short]; });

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
    const store = {}, St = load(NAMES, store); watch(St, 71001, '+3', 4); const v = store[KEY], ob = v && v.ob; return [!!ob && JSON.stringify(ob.all) === '[1.5,1]' && JSON.stringify(ob.lg['Serie A']) === '[1.5,1]' && store.socadd === undefined && Object.keys(ob).sort().join() === 'all,lg', { v, old: store.socadd }]; });
  T('4f. …and a competition whose halves run long past the board is given more: six halves 3.5 past "+3" — its "+3" now well over 4.25', () => {
    const store = {}, St = load(NAMES, store); for (let k = 0; k < 6; k++) watch(St, 71100 + k, '+3', 6, 'Serie B');
    const g = gm(71200, 2, 90, 0, 1, 1, { context: '+3', conference: 'Serie B' }); St.cur.sport = 'soccer'; Object.assign(St.cur, { game: g, liveTeamBox: TB(), liveBox: [], boxAt: Date.now() }); const a = St.socAddOf(g, 1);
    const g2 = gm(71201, 2, 90, 0, 1, 1, { context: '+3', conference: 'Serie C' }); St.cur.game = g2; const b = St.socAddOf(g2, 1);
    return [a > 5.3 && a < 6 && b > 4.25 && b < a, { a, b, ob: store[KEY] && store[KEY].ob }]; });
  T('(guard) a half with no board measures nothing past one (the estimate\'s own measure as before)', () => { const store = {}, St = load(NAMES, store); watch(St, 71002, '', 4); const v = store[KEY]; return [!!v && !v.ob && v.all && v.all[2] === 1, v]; });
}

// ── 5. (review, IMPORTANT 2) the league's measure begun afresh: 'socadd' was fitted to the double-counted estimate ──
{
  const OLD = { socadd: { v: 1, all: [27, 37.2, 6], lg: { 'Serie A': [27, 37.2, 6] }, seen: [] } };
  T('5a. a measure kept under the old key (six halves fitted to the doubled count: ×0.79) is never read: the estimate stands (×1)', () => { const St = load(NAMES, JSON.parse(JSON.stringify(OLD))); const f = St.saFactor('Serie A'); return [Math.abs(f - 1) < 1e-9, f]; });
  T('5b. …a half measured now is kept under socadd2, never the old key', () => {
    const store = JSON.parse(JSON.stringify(OLD)), St = load(NAMES, store); const g = gm(72001, 2, 90, 0, 1, 1); Object.assign(St.cur, { sport: 'soccer', game: g, key: 'soccer:72001', gameId: g.id, liveTeamBox: TB(), liveBox: [pb(A, 1), pb(H, 1)], livePeriods: [], liveInjuries: [], boxAt: Date.now() });
    St.saObs(g, 1.8e12); St.saObs({ ...g, timeRemainingSeconds: 4 }, 1.8e12 + 30000); St.saObs({ ...g, timeRemainingSeconds: 4, status: 'closed', isClosed: true }, 1.8e12 + 60000);
    return [store[KEY] && store[KEY].all[2] === 1 && JSON.stringify(store.socadd) === JSON.stringify(OLD.socadd), { n: store[KEY], old: store.socadd }]; });
  T('5c. 📈 shows none of the old key\'s halves', () => { const St = load(NAMES, JSON.parse(JSON.stringify({ socadd: { v: 1, all: [66, 55, 14], lg: { 'Premier League': [36, 30, 8] }, seen: [] } }))); const h = St.saRecHtml('soccer'); return [h === '', h]; });
  T('5d. …and the new measure\'s board line once three halves are kept: "past Real\'s board: 1.5\' on average (3 halves)"', () => {
    const St = load(NAMES, { [KEY]: { v: 1, all: [0, 0, 0], lg: {}, seen: [], ob: { all: [4.5, 3], lg: { 'Serie A': [4.5, 3] } } } }); const h = (St.saRecHtml('soccer') || '').replace(/<[^>]+>/g, ''); return [/past Real's board: 1\.5' on average \(3 halves\) — now adds 1\.3'/.test(h), h]; });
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
  // (feedback batch, Dec 28 2026: a miss that small is no lean — nothing of it is told, and never as "0.0 too low" over many games either: tests/v250_told_words_unit.js)
  T('8a. learnBlock: a miss of 0.0 is told as none at all, over 4 games and over 400 — never "-0.0", never "0.0 too low"', () => { const many = { ...L0, games: 400, statErr: { SOT: { n: 400, sum: -8, abs: 60 } }, score: { pre: { n: 400, totB: -8, tot: 20, marB: -9, mar: 20 } } }, b = X.learnBlock('soccer'), c = load(['learnBlock'], { 'learn:soccer': many, settings: { minConf: 60, learn: true } }).learnBlock('soccer'); return [[b, c].every(x => /Correct nothing for it\./.test(x) && !/-0\.0|0\.0 too|SOT/.test(x)), [b, c]]; });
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

// ── 10. (re-review, finding 1) a reading made while the board is up: its moment on the board's ruler, so its lines decay through added time ──
{
  const q = fn => (S.saQuiet ? S.saQuiet(fn) : fn());
  const recAt = (id, mm, ss, ctx, pp = 1.08) => { const g0 = gm(id, 2, mm, ss, 1, 1, { context: ctx }); onScreen(g0, [{ teamId: A, lineup: {}, bench: [], subMinutes: {} }, { teamId: H, lineup: {}, bench: [], subMinutes: {} }], []); const f0 = q(() => S.fracLeftRaw(g0, 'soccer'));
    return { sport: 'soccer', at: 1, frac: f0, fracRaw: f0, pred: { projected_points: { away: pp, home: pp }, team_picks: [], player_props: [] }, names: { a: ['AAA'], h: ['HHH'] }, live: { away: 1, home: 1, period: 'H2', pnum: 2 } }; };
  const OV = { market: 'Total Goals', pick: 'Over 2.5', confidence: 15, team: 'game', counts: 'score' };
  const at = (rec, id, mm, ss, ctx, o) => { const g = gm(id, 2, mm, ss, 1, 1, { context: ctx }); onScreen(g, [{ teamId: A, lineup: {}, bench: [], subMinutes: {} }, { teamId: H, lineup: {}, bench: [], subMinutes: {} }], []); const st = S.trackPick(OV, false, rec, g, null, o); return { p: st && st.p, B: S.liveBase(rec, g, o || {}), g }; };
  T('10a. the reviewer\'s case: a reading at 90\'+1, 1-1, "+6" up (projected 1.08-1.08): its Over 2.5 falls minute by minute to 90\'+6 — never held at the reading\'s 14.5% through added time', () => {
    const rec = recAt(74001, 90, 1, '+6'), ps = [1, 2, 3, 4, 5, 6].map(ss => at(rec, 74001, 90, ss, '+6').p);
    return [ps.every(Number.isFinite) && ps.every((p, k) => k === 0 || p < ps[k - 1] - 0.005) && ps[5] < ps[0] / 2, ps.map(p => p && +p.toFixed(4))]; });
  T('10b. a reading at 85\' (before the board): from the board\'s first sighting at 88\' its Over falls — never sat at its share\'s cap of 1 until 90\'+3', () => {
    const rec = recAt(74002, 85, 0, '', 1.4), ps = [[88, 0], [89, 0], [90, 1], [90, 3]].map(([mm, ss]) => at(rec, 74002, mm, ss, '+6').p);
    return [ps.every(Number.isFinite) && ps.every((p, k) => k === 0 || p < ps[k - 1] - 0.003), ps.map(p => p && +p.toFixed(4))]; });
  T('(guard) a reading at 80\': its moment is the same on either ruler (no added time counted at 80\'), so the board at 88\' moves its Over only by the time it adds now — up, never down — and from there it falls', () => {
    const rec = recAt(74003, 80, 0, '', 1.4), a = at(rec, 74003, 88, 0, ''), b = at(rec, 74003, 88, 0, '+6'), c = at(rec, 74003, 89, 0, '+6');
    return [a.B && b.B && Math.abs(a.B.f0 - b.B.f0) < 1e-12 && b.p > a.p && c.p < b.p, { f0: [a.B && a.B.f0, b.B && b.B.f0], p: [a.p, b.p, c.p] }]; });
  T('(guard) noNote (what Claude is told) and noEn (the drift trigger\'s price) still price with no board at all — the reading\'s moment and the clock both the estimate\'s', () => {
    const rec = recAt(74004, 90, 1, '+6'); const r = [];
    for (const o of [{ noNote: true }, { noEn: true }]) { const x = at(rec, 74004, 90, 3, '+6', o), y = at(rec, 74004, 90, 3, '', o); r.push(x.B && y.B && Math.abs(x.B.f0 - y.B.f0) < 1e-12 && Math.abs(x.B.fNow - y.B.fNow) < 1e-12 && Math.abs(x.p - y.p) < 1e-12 && !x.B.sb); }
    return [r.every(Boolean), r]; });
  T('10c. Wait for the drop\'s moment of the game on screen at its clock now (made up, `sbr`) is priced as its card: the reading\'s moment on the board\'s ruler too', () => {
    const rec = recAt(74005, 90, 1, '+6'), c = at(rec, 74005, 90, 3, '+6'), f = S.fracLeftRaw(c.g, 'soccer'), mk = { ...c.g, madeUp: true, sbr: 1, fracKnown: f }, B = S.liveBase(rec, mk);
    return [c.B && B && c.B.k < 0.9 && Math.abs(B.k - c.B.k) < 1e-9, { card: c.B && c.B.k, made: B && B.k }]; });
  T('10d. …and scalpPlan prices the game on screen\'s own moment so (its `br`), its planned minute made up (`gq`, no board of another moment)', () => {
    const ok = /const s0 = row0 && stAt\(row0, f0, 0, 0, live && sp === 'soccer' && !!cur\.game\)/.test(SRC) && /gq = \{ \.\.\.g0, madeUp: true, /.test(SRC) && /const gAt = \(f, da, dh, br\) => \(\{ \.\.\.g0, madeUp: true, \.\.\.\(br \? \{ sbr: 1 \} : \{\}\)/.test(SRC); return [ok, ok]; });
}

// ── 11. (re-review, finding 2 — kept by the coordinator) Real's own status words reach Claude as before; the board's arithmetic never does ──
{
  let B = null; try { B = load(['brief', 'cur'], { settings: { minConf: 60 } }); } catch { B = null; }
  const soc = ctx => { const { mkLive } = require('./_cc146'); const d = structuredClone(mkLive(2, 90, [1, 1], 0.9));
    Object.assign(d.game, { sport: 'soccer', period: 2, periodName: '2nd Half', timeRemainingMinutes: 90, timeRemainingSeconds: 2, awayTeamScore: 1, homeTeamScore: 1, conference: 'Serie A', context: ctx });
    for (const td of [d.teamData[1], d.teamData[4]]) for (const x of td.games) { x.sport = 'soccer'; x.homeTeamScore %= 4; x.awayTeamScore %= 3; }
    for (const f of d.teamFeeds) for (const x of f.games) x.sport = 'soccer';
    const it = k => ({ s: d.game.season, v: k % 2 ? 'vs' : '@', sc: ['2-1', '1-1', '0-2', '3-1', '1-0', '2-2', '0-1', '1-3'][k], o: ['W', 'T', 'L', 'W', 'W', 'T', 'L', 'L'][k] });
    d.flow.sched = { 11: Array.from({ length: 8 }, (_, k) => it(k)), 22: Array.from({ length: 8 }, (_, k) => it(7 - k)) }; return d; };
  const txt = d => { Object.assign(B.cur, { sport: 'soccer', game: d.game, key: 'soccer:1', gameId: 1 }); const b = B.brief(d); return String(typeof b === 'string' ? b : b?.text || ''); };
  T('11a. brief() at 90\'+2 with "+3" against the same game with none: only Real\'s own words differ (the # GAME line\'s "— +3", COMPETITION\'s "· +3") — no SCORING MODEL figure, share or minute', () => {
    if (!B) return [false, 'no brief'];
    const a = txt(soc('+3')).split('\n'), b = txt(soc('')).split('\n'); if (a.length !== b.length) return [false, { a: a.length, b: b.length }];
    const diff = a.map((l, k) => [l, b[k]]).filter(([x, y]) => x !== y), strip = l => l.replace(/ (?:—|·) \+3$/, '').replace(/ — [A-Z][a-z]{2}, \d+ [A-Z][a-z]{2} \d{4} [\d:]+ GMT/, '');
    const only = diff.every(([x, y]) => strip(x) === strip(y)), model = a.some(l => /^# SCORING MODEL/.test(l));
    return [model && diff.length === 2 && only && diff.some(([x]) => /status: inprogress — \+3$/.test(x)) && diff.some(([x]) => /^This match: Serie A · \+3$/.test(x)), diff.map(([x, y]) => [x.slice(0, 160), y.slice(0, 160)])]; });
}

// ── 12. (re-review, nit 3) a moment rebuilt from the game on screen at another period takes no board of it ──
{
  T('12a. on screen at 45\'+2 with the 1st half\'s "+3": the same game rebuilt at 89\' of the 2nd half (scalpPlan\'s planned minute, boxThen\'s box) has the 2nd half\'s estimate, not "+3"', () => {
    const g = gm(75001, 1, 45, 2, 0, 1, { context: '+3' }); onScreen(g, TB()); const r = { ...g, period: 2, periodName: '2nd Half', timeRemainingMinutes: 89, timeRemainingSeconds: 0 };
    const a = S.socAddOf(r, 1), e = S.socAddOf({ ...r, context: '' }, 1), on = S.socAddOf(g, 0); return [Math.abs(a - e) < 1e-9 && Math.abs(on - 4.25) < 1e-9, { a, e, on }]; });
}

// ── 13–14. (re-review, nits 4 and 5) the board kept beside the half's watch, remembered while the half lasts, and a stale "+N" set aside ──
{
  const SUB89 = { 106: { subOffMinute: "89'" }, 156: { subOnMinute: "89'" } };
  const tb89 = () => TB().map(t => ({ ...t, subMinutes: { ...t.subMinutes, ...SUB89 }, bench: t.bench.map(b => (SUB89[b.id] ? { ...b, subOnMinute: "89'" } : b)) }));
  const seat = (St, g, tb) => Object.assign(St.cur, { sport: 'soccer', game: g, key: `soccer:${g.id}`, gameId: g.id, watch: { sport: 'soccer', id: g.id }, liveTeamBox: tb, liveBox: [pb(A, 1), pb(H, 1)], livePeriods: [], liveInjuries: [], boxAt: Date.now() });
  const sees = (St, id, list, T0 = 1.9e12) => { let t = T0; for (const [mm, ss, ctx, tb, more] of list) { const g = gm(id, 2, mm, ss, 1, 1, { context: ctx, ...(more || {}) }); seat(St, g, tb || TB()); St.saObs(g, (t += 30000)); } };
  T('13a. a half with Real\'s board up from 88\': what was said is still the estimate at the end of regulation — a substitution at 89\' in it (the watch opens at 90:00, as before the board)', () => {
    const store = {}, St = load(NAMES, store); const id = 76001;
    sees(St, id, [[88, 0, '+4'], [89, 30, '+4', tb89()], [90, 0, '+4', tb89()], [90, 5, '+4', tb89()], [90, 5, '+4', tb89(), { status: 'closed', isClosed: true }]]);
    const g = gm(id, 2, 90, 0, 1, 1); seat(St, g, tb89()); const e90 = St.socAddBase(g, 1, 90); const g88 = gm(id + 1, 2, 88, 0, 1, 1); seat(St, g88, TB()); const e88 = St.socAddBase(g88, 1, 90);
    const v = store[KEY]; return [v && Math.abs(v.all[1] - e90) < 1e-9 && e90 > e88 && v.ob && JSON.stringify(v.ob.all) === '[1.5,1]', { est: v && v.all, e90, e88, ob: v && v.ob }]; });
  T('14a. a board Real drops from `context` mid added time is remembered while the half lasts: "+5" seen at 90\'+1, none at 90\'+2 — still 6.25 added, and half a minute left at 90\'+7', () => {
    const St = load(NAMES, {}); const id = 76002; sees(St, id, [[90, 0, '+5'], [90, 1, '+5'], [90, 2, '']]);
    const g = gm(id, 2, 90, 2, 1, 1); seat(St, g, TB()); const a = St.socAddOf(g, 1); const g7 = gm(id, 2, 90, 7, 1, 1); seat(St, g7, TB()); const l = St.socLeft(g7); return [Math.abs(a - 6.25) < 1e-9 && Math.abs(l - 0.5) < 1e-9, { a, l }]; });
  T('14b. a 1st half\'s "+3" left standing in `context` into the 2nd (seen at 60\' and 75\'): at 88\'30 it is no board — the estimate', () => {
    const St = load(NAMES, {}); const id = 76003; sees(St, id, [[60, 0, '+3'], [75, 0, '+3'], [88, 30, '+3']]);
    const g = gm(id, 2, 88, 30, 1, 1, { context: '+3' }); seat(St, g, TB()); const a = St.socAddOf(g, 1), e = St.socAddOf({ ...g, context: '' }, 1); return [Math.abs(a - e) < 1e-9, { a, e }]; });
  T('(guard) …but once Real has cleared it (80\'), a "+3" posted at 89\' is the board', () => {
    const St = load(NAMES, {}); const id = 76004; sees(St, id, [[60, 0, '+3'], [80, 0, ''], [89, 0, '+3']]);
    const g = gm(id, 2, 89, 0, 1, 1, { context: '+3' }); seat(St, g, TB()); const a = St.socAddOf(g, 1); return [Math.abs(a - 4.25) < 1e-9, a]; });
  T('(guard) the 1st half\'s board remembered is the 1st half\'s only: none in the 2nd half\'s added time with no board of its own', () => {
    const run = c1 => { const St = load(NAMES, {}); const id = 76005; let h1 = null; for (const [per, mm, ss, ctx] of [[1, 45, 1, c1], [1, 45, 2, c1], [1, 45, 3, ''], [2, 46, 0, ''], [2, 90, 1, '']]) { const g = gm(id, per, mm, ss, 1, 1, { context: ctx }); seat(St, g, TB()); St.saObs(g, 1.9e12 + mm * 60000 + ss * 1000); if (per === 1 && ss === 3) h1 = St.socAddOf(g, 0); }
      const g = gm(id, 2, 90, 1, 1, 1); seat(St, g, TB()); return [St.socAddOf(g, 1), h1]; };
    const [a, h1] = run('+3'), [e] = run(''); return [Math.abs(a - e) < 1e-9 && Math.abs(h1 - 4.25) < 1e-9, { a, e, h1 }]; });
}

// ── 15. (re-review, nit 6) askClaude quiet throughout: the blend carried into the reading's tables at the moment Claude was told ──
T('15a. askClaude\'s blendCarry (its playedAt) runs inside saQuiet', () => { const ok = /saQuiet\(\(\) => blendCarry\(reading, cctx\)\)/.test(SRC) && /function brief\(d\) \{ const it = briefGen\(d\); for \(;;\) \{ const r = saQuiet\(\(\) => it\.next\(\)\);/.test(SRC); return [ok, ok]; });
// ── 16. (1.70.2, the re-review's last check — nits A–C) a big board never blanks a card, a board Real posts before the window is the board, and
//        a reading made past the estimate's end is priced at its own moment ──
{
  const q = fn => (S.saQuiet ? S.saQuiet(fn) : fn()), TBE = () => [{ teamId: A, lineup: {}, bench: [], subMinutes: {} }, { teamId: H, lineup: {}, bench: [], subMinutes: {} }];
  const recAt = (id, per, mm, ss, ctx, at, pp = 1.4) => { const g0 = gm(id, per, mm, ss, 1, 1, { context: ctx }); onScreen(g0, TBE(), []); const f0 = q(() => S.fracLeftRaw(g0, 'soccer'));
    return { sport: 'soccer', at, frac: f0, fracRaw: f0, pred: { projected_points: { away: pp, home: pp }, team_picks: [], player_props: [] }, names: { a: ['AAA'], h: ['HHH'] }, live: { away: 1, home: 1, period: per === 2 ? 'H2' : 'H1', pnum: per } }; };
  const OV = { market: 'Total Goals', pick: 'Over 2.5', confidence: 15, team: 'game', counts: 'score' };
  const px = (rec, id, per, mm, ss, ctx) => { const g = gm(id, per, mm, ss, 1, 1, { context: ctx }); onScreen(g, TBE(), []); const st = S.trackPick(OV, false, rec, g, null), B = S.liveBase(rec, g); return { p: st && st.p, k: B && B.k }; };
  T('16a. (A) a reading at 81\', "+12" up from 88\' (more added time than the fade\'s 10 minutes): its card priced at every minute to 90\'+1 — never blank', () => {
    const rec = recAt(77001, 2, 81, 0, '', 1), ps = [[88, 0], [89, 0], [90, 0], [90, 1], [90, 3]].map(([mm, ss]) => px(rec, 77001, 2, mm, ss, '+12').p);
    return [ps.every(Number.isFinite), ps.map(p => p && +p.toFixed(4))]; });
  T('…and a 1st-half reading at 41\', "+6" up from 43\': priced at 45:00 and 45\'+2', () => {
    const rec = recAt(77002, 1, 41, 0, '', 1), ps = [[43, 0], [44, 0], [45, 0], [45, 2]].map(([mm, ss]) => px(rec, 77002, 1, mm, ss, '+6').p);
    return [ps.every(Number.isFinite), ps.map(p => p && +p.toFixed(4))]; });
  T('(guard) a game before the reading on the estimate\'s ruler is still no price: a reading at 85\', the clock read back at 79\' with "+6" in `context`', () => {
    const rec = recAt(77003, 2, 85, 0, '', 1), x = px(rec, 77003, 2, 79, 0, '+6'); return [x.p == null, x]; });
  T('16b. (B) `context` empty at 86\', Real posts "+4" at 87\' and keeps it: from 88\' it is the board (4 and what play runs past it, 5.25) — never set aside as a stale one', () => {
    const St = load(NAMES, {}), id = 77004; let t = 1.9e12; const seat = g => Object.assign(St.cur, { sport: 'soccer', game: g, key: `soccer:${g.id}`, gameId: g.id, watch: { sport: 'soccer', id: g.id }, liveTeamBox: TB(), liveBox: [pb(A, 1), pb(H, 1)], livePeriods: [], liveInjuries: [], boxAt: Date.now() });
    for (const [mm, ctx] of [[60, ''], [86, ''], [87, '+4'], [88, '+4']]) { const g = gm(id, 2, mm, 0, 1, 1, { context: ctx }); seat(g); St.saObs(g, (t += 30000)); }
    const g = gm(id, 2, 88, 0, 1, 1, { context: '+4' }); seat(g); const a = St.socAddOf(g, 1); return [Math.abs(a - 5.25) < 1e-9, a]; });
  T('16c. (C) a reading at 90\'+3 with "+6" up and the estimate past its end (its moment at the estimate\'s floor): at its own moment the card is the reading\'s — its share k 1, never put 1.5 minutes earlier', () => {
    const rec = recAt(77005, 2, 90, 3, '+6', Date.now()), x = px(rec, 77005, 2, 90, 3, '+6'); return [x.k != null && Math.abs(x.k - 1) < 1e-3, x]; });
  T('16d. …and a minute after it (saved a minute ago, the clock at 90\'+4) it runs down: k 3.25 / 4.25 of the board\'s ruler', () => {
    const rec = recAt(77006, 2, 90, 3, '+6', Date.now() - 60000), x = px(rec, 77006, 2, 90, 4, '+6'); return [x.k != null && Math.abs(x.k - 3.25 / 4.25) < 0.02, x]; });
}
done();
