// 1.70.8 (soccer) — the user, Dec 20 2026: "Split `SOC_SHRINK` so total-goal expectation keeps the stronger league pull (`12`) while team
// strength/margin/winner keeps a lighter pull (test around `6` on tune)." goalsModel works each side's attack and defence out twice —
// pulled SOC_SHRINK (12) matches toward the league and SOC_SHRINK_SIDE (6, the user's figure — 1.70.8 ships 6; the agent froze 8 as its best and 6 as its alternative) — and keeps the first's total, shared between the sides as the
// second shares its own (away = total × a' / (a' + h')). Every reader takes that one pair: the kick-off chances, out.pre, mdlKeep's mk,
// the in-play rest, the free look. SOC_SHRINK_SIDE = 12 is 1.70.5 to the last digit.
// The fixtures are made up. Run: node tests/v1708_soccer_unit.js   (RP_FILE = another copy of the script runs it on that one)
'use strict';
const { load } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const fs = require('fs'), path = require('path');
const FILE = process.env.RP_FILE || path.join(__dirname, '..', 'real-predictor.user.js');
const SRC = fs.readFileSync(FILE, 'utf8');
let n = 0, bad = 0;
const check = (what, ok, got) => { n++; if (!ok) bad++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${ok || got === undefined ? '' : ` → ${JSON.stringify(got)}`}`); };
const part = (what, fn) => { try { fn(); } catch (e) { check(`${what} (this part could not run)`, false, String((e && e.stack) || e).slice(0, 300)); } };
const NAMES = ['goalsModel', 'mdlKeep', 'soccerRest', 'gameOpen', 'goalCurve'];
// a copy of the script with its pulls set: total → SOC_SHRINK, side → SOC_SHRINK_SIDE (where the copy has one)
const variant = (tot, sideK) => {
  let s = SRC.replace(/const SOC_SHRINK = \d+;/, `const SOC_SHRINK = ${tot};`);
  if (sideK != null) s = s.replace(/const SOC_SHRINK_SIDE = \d+;/, `const SOC_SHRINK_SIDE = ${sideK};`);
  return load(NAMES, { settings: { minConf: 60 } }, { src: s });
};
const SIDE = +((/const SOC_SHRINK_SIDE = (\d+);/.exec(SRC) || [])[1] || 6); // (1.70.5 has none: its split is checked against the 6-pull)
let X = null, P12 = null, P6 = null;
try { X = load(NAMES, { settings: { minConf: 60 } }, { file: FILE }); P12 = variant(12, 12); P6 = variant(SIDE, SIDE); } catch (e) { check('loads', false, String(e)); }

const sched = (sc, home) => sc.map(([u, t], i) => ({ g: 100 + i, s: 2026, sc: `${Math.max(u, t)}-${Math.min(u, t)}`, o: u > t ? 'W' : u < t ? 'L' : 'D', opp: 50 + i, v: home(i) ? 'vs' : '@', d: 'x' }));
// a strong away side (2.6 for, 0.6 against over 8) at a weak home side (0.9 for, 2.1 against over 8) — few matches, so the pull matters
const A = Array.from({ length: 8 }, (_, i) => [2 + (i % 3 === 0 ? 2 : 0) + (i % 2), i % 3 === 1 ? 1 : 0]), H = Array.from({ length: 8 }, (_, i) => [i % 2, 2 + (i % 4 === 0 ? 1 : 0)]);
const mkD = (live = false, g = {}) => ({ game: { id: 1, sport: 'soccer', season: 2026, awayTeamId: 1, homeTeamId: 2, status: live ? 'live' : 'scheduled', ...g }, teamIds: [1, 2], live, deep: {}, extra: {}, flow: { sched: { 1: sched(A, i => i % 2 === 0), 2: sched(H, i => i % 2 === 1) } } });

part('the split: the total from the 12-pull, the shares from the lighter pull', () => {
  const m = X.goalsModel(mkD()), m12 = P12.goalsModel(mkD()), m6 = P6.goalsModel(mkD());
  check('1a: the script has SOC_SHRINK 12 and a lighter SOC_SHRINK_SIDE (4–11)', /const SOC_SHRINK = 12;/.test(SRC) && /const SOC_SHRINK_SIDE = \d+;/.test(SRC) && SIDE >= 4 && SIDE < 12, SIDE);
  check('1b: the expected total is the 12-pull\'s (1.70.5\'s)', Math.abs(m.pre.T - m12.pre.T) < 1e-12, { got: m.pre.T, want: m12.pre.T });
  check(`1c: the away side's share of it is the ${SIDE}-pull's`, Math.abs(m.pre.a / m.pre.T - m6.pre.a / m6.pre.T) < 1e-12, { got: m.pre.a / m.pre.T, want: m6.pre.a / m6.pre.T, at12: m12.pre.a / m12.pre.T });
  check('1d: so the sides are further apart than 1.70.5 had them', m.pre.a / m.pre.h > m12.pre.a / m12.pre.h + 0.01, [m.pre.a / m.pre.h, m12.pre.a / m12.pre.h]);
  const pois = (mu, k) => { let q = Math.exp(-mu); for (let i = 1; i <= k; i++) q *= mu / i; return q; };
  let hw = 0, dr = 0, aw = 0; for (let i = 0; i <= 9; i++) for (let j = 0; j <= 9; j++) { const q = pois(m.pre.a, i) * pois(m.pre.h, j); if (i > j) aw += q; else if (i < j) hw += q; else dr += q; }
  check('1e: the kick-off chances are the pair\'s own (one pair, no second path)', Math.abs(hw - m.pre.hw) < 1e-12 && Math.abs(dr - m.pre.dr) < 1e-12 && Math.abs(aw - m.pre.aw) < 1e-12, [hw, m.pre.hw]);
  const mk = X.mdlKeep(m, 'soccer');
  check('1f: the kept rates (mdlKeep\'s mk) are the pair', mk && Math.abs(mk.a - m.pre.a) < 6e-4 && Math.abs(mk.h - m.pre.h) < 6e-4, mk);
});
part('in play the rest is from the same pair', () => {
  const g = { status: 'live', period: 2, awayTeamScore: 1, homeTeamScore: 0, clock: { minutes: 60 }, timeRemainingMinutes: 30, timeRemainingSeconds: 0 };
  const m = X.goalsModel(mkD(true, g)), m12 = P12.goalsModel(mkD(true, g));
  check('2a: the live block exists', !!(m && m.live), m && Object.keys(m));
  const share = x => x.live.rest[0] / (x.live.rest[0] + x.live.rest[1]);
  check('2b: the away side\'s share of the rest moves with the pair (larger than 1.70.5\'s)', share(m) > share(m12) + 0.005, [share(m), share(m12)]);
});
part('SOC_SHRINK_SIDE = SOC_SHRINK is 1.70.5 to the last digit (a guard: holds on 1.70.5 too)', () => {
  const src = gitShow('9a55bde'); // 1.70.5 on main
  if (!src) { noHistory(check, '9a55bde', '3a: the side pull at 12 against 1.70.5'); return; }
  const V = load(NAMES, { settings: { minConf: 60 } }, { src });
  const g = { status: 'live', period: 2, awayTeamScore: 1, homeTeamScore: 0, clock: { minutes: 60 }, timeRemainingMinutes: 30, timeRemainingSeconds: 0 };
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const Q12 = load(NAMES, { settings: { minConf: 60 } }, { src: require('./_soc').noSoc(SRC).replace(/const SOC_SHRINK_SIDE = \d+;/, 'const SOC_SHRINK_SIDE = 12;') }); // (in play soccer's own clock is taken out as well: it moves what is left)
  const a = P12.goalsModel(mkD()), b = V.goalsModel(mkD()), al = Q12.goalsModel(mkD(true, g)), bl = V.goalsModel(mkD(true, g));
  check('3a: with the side pull at 12 the model is 1.70.5\'s, pre-game and in play, to the last digit', same(a.pre, b.pre) && same(al.live, bl.live), [a.pre.a, b.pre.a]);
});
part('nothing new to Claude: no new words', () => {
  check('4a: SCORING MODEL\'s heading and its lines\' words as 1.70.5 wrote them', SRC.includes("# SCORING MODEL (the script's own goals model, from Real's results and xG — not odds)") && SRC.includes('Before kick-off: ${tk(A)} ${f2(P.a)} – ${tk(H)} ${f2(P.h)} goals, total ${f2(P.T)}'));
});
console.log(`\n${n} checks, ${bad} wrong`);
process.exit(bad ? 1 : 0);
