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
// Made-up boxes and games in Real's shapes (LAZ @ FRO's changes: 48', 65', 76' for one side, 56', 67', 76' for the other). Display and the
// clock only: no request, no Claude call, nothing new to Claude but the sign of a zero.
//   node tests/v1701w2_unit.js   (RP_FILE=<another copy of the script> runs it on that copy: on 0105315 every check but the "(guard)"
//   ones fails; a name the copy lacks makes its checks fail, never the file stop)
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
const NAMES = ['cur', 'saCounts', 'socAddOf', 'socAddBase', 'socLeft', 'socAddTxt', 'saWhyTxt', 'saBoard', 'projLines', 'tableLines'];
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
T('2a. SHU @ WBA at 90:00 with "+5": the added time is 5 and the time left is 5 minutes', () => { const g = gm(100000604, 2, 90, 0, 0, 2, { context: '+5' }); onScreen(g, TB()); const a = S.socAddOf(g, 1), l = S.socLeft(g); return [a === 5 && Math.abs(l - 5) < 1e-9, { a, l }]; });
T('2b. at 90+4\' with "+5": one minute left', () => { const g = gm(100000605, 2, 90, 4, 0, 2, { context: '+5' }); onScreen(g, TB()); const l = S.socLeft(g); return [Math.abs(l - 1) < 1e-9, l]; });
T('2c. SVW @ FCB\'s 1st half at 45+2\' with "+3": the 1st half\'s added time is 3', () => { const g = gm(60259, 1, 45, 2, 0, 1, { context: '+3' }); onScreen(g, TB()); const a = S.socAddOf(g, 0); return [a === 3, a]; });
T('2d. the tiles say it as Real\'s: "+5\' added on Real\'s board", with no breakdown of an estimate beside it', () => {
  const g = gm(100000606, 2, 90, 2, 0, 2, { context: '+5' }); onScreen(g, TB()); const t = S.socAddTxt(g), w = S.saWhyTxt(g); return [t === "+5' added on Real's board" && w === '', { t, w }]; });
T('2e. a board seen in the 88th minute already counts (Real can post it before 90:00)', () => { const g = gm(100000607, 2, 88, 30, 0, 2, { context: '+4' }); onScreen(g, TB()); const a = S.socAddOf(g, 1); return [a === 4, a]; });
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
done();
