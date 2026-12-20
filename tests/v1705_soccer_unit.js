// 1.70.5 (soccer) — the user: "Soccer: test shot and chance quality (SOT, dangerous attacks, xG proxies), red-card impact, back-loaded
// and stoppage-time curves, game-state slowdown." What ships of the tuning set's replay (the figures are in the script's comments):
//   shrink — the goals model pulled toward the league by 12 matches (SOC_SHRINK; 6 before), xG and results alike;
//   reds   — a red card's weight on the rest: a side a man down × 0.75, the other × 1.3 (RED_CARD; 0.68 / 1.22 before).
// Shots as the tempo, the in-game rate's size and added time were measured and not taken: nothing of them is in the script.
// The fixtures are made up. Run: node tests/v1705_soccer_unit.js   (RP_FILE = another copy of the script runs it on that one)
'use strict';
const { load } = require('./_script');
const fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${JSON.stringify(got)}`}`); };
const part = (what, fn) => { try { fn(); } catch (e) { check(`${what} (this part could not run)`, false, String((e && e.stack) || e).slice(0, 300)); } };
let X = null; try { X = load(['goalsModel', 'soccerRest', 'gameOpen'], { settings: { minConf: 60 } }, { file: FILE }); } catch (e) { check('loads', false, String(e)); }

part('reds: a red card since the reading moves each side\'s rest', () => {
  const r0 = X.soccerRest(1.2, 1.5, 0, 0, 0, 0, 0.5, 0.4, {}), r1 = X.soccerRest(1.2, 1.5, 0, 0, 0, 0, 0.5, 0.4, { redA: 1 });
  check('1a: the side a man down scores 0.75 of its rest (0.68 before)', Math.abs(r1.ra / r0.ra - 0.75) < 1e-9, r1.ra / r0.ra);
  check('1b: the side a man up 1.3 (1.22 before)', Math.abs(r1.rh / r0.rh - 1.3) < 1e-9, r1.rh / r0.rh);
});
part('no shots path ships', () => {
  check('2a: gameOpen is 1.63.13\'s (no fourth argument read, no SOC_SHOT, no ch0)', !/SOC_SHOT|socShotsSince|recNow\.ch0/.test(SRC) && Math.abs(X.gameOpen(0.8, 0.8, 0.8) - 1) < 1e-9);
});
part('shrink: from results alone, a side is pulled to the league by 12 matches', () => {
  const sched = (sc, home) => sc.map(([u, t], i) => ({ g: 100 + i, s: 2026, sc: `${Math.max(u, t)}-${Math.min(u, t)}`, o: u > t ? 'W' : u < t ? 'L' : 'D', opp: 50 + i, v: home(i) ? 'vs' : '@', d: 'x' }));
  const A = Array.from({ length: 12 }, (_, i) => [3 + (i % 2), 0]), H = Array.from({ length: 12 }, (_, i) => [1, 1]);
  const d = { game: { id: 1, sport: 'soccer', season: 2026, awayTeamId: 1, homeTeamId: 2, status: 'scheduled' }, teamIds: [1, 2], live: false, deep: {}, extra: {}, flow: { sched: { 1: sched(A, i => i % 2 === 0), 2: sched(H, i => i % 2 === 1) } } };
  const gm = X.goalsModel(d), att = gm.sides[0].att, r = 3.5 / gm.lg;
  check('3: a side scoring 3.5 a match over 12 — its attack (12 × r + 12) / 24, 6 before', Math.abs(att - (12 * r + 12) / 24) < 1e-9, { att, want: (12 * r + 12) / 24, before: (12 * r + 6) / 18 });
});
console.log(`\n${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
