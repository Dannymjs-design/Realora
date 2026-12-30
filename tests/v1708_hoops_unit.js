// 1.70.8 (merge) — basketball's pre-game model, two pieces in HOOPS_PRE (hoopsModel):
//   (a) the NBA's home edge 1.5 (2.5 before), where the margin is used: the overtime points (otPts) and the one-sided-game chance. The NBA's
//       points before the tip (pre.a / pre.h) carry no home edge, as before.
//   (b) men's college's points carry the model's margin (`pts`): pre.a = (T − m0) / 2, pre.h = (T + m0) / 2 — T the model's total, m0 the margin
//       it already works out (the net ratings' difference × 1.25, + home 3). 1.70.5's "× 1.25" was measured on the margin, which the points never
//       carried: the free look's "X by N", SCORING MODEL's "Before tip", the tiles' model line (mdlKeep's rates) and the split of the rest in
//       play (hoopsRest, mdlHoops) now show it. The total is the model's own either way.
//   §1 the constants.  §2 the NBA (a).  §3 men's college (b).  §4 (guards) the WNBA, women's college and the NBA's points as 1.70.5's.
//   §5 (guard) nothing new to Claude: the briefing's words are 1.70.5's — only numbers move.
// The fixtures are made up, in Real's shapes.
//   node tests/v1708_hoops_unit.js   (RP_FILE=<another copy> runs it against that copy — every check not marked "(guard)" fails on 1.70.5)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
require('./_script').always.noLead = 1; // (1.84.59: an NBA lead's own give-back and the 4th quarter's share taken out — they are tests/v234_lead_back_unit.js's; what this file checks is something else)
require('./_script').always.noOti = 1; // (the NBA's overtime counted once in its totals is tests/lab_ot_once_unit.js's; the NBA is a guard here)
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE && !opts.src ? { file: FILE } : {}) });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const near = (x, y, e = 1e-9) => Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= e;
const BASE_REF = '9a55bde', OLD = gitShow(BASE_REF); // (1.70.5 on main)

const A = 11, H = 22, NOW = new Date('2026-12-02T23:30:00Z');
const TM = { [A]: { id: A, key: 'AWY', name: 'Aways', conference: 'East' }, [H]: { id: H, key: 'HOM', name: 'Homes', conference: 'West' } };
let gid = 5000;
const rows = (n, season, gen) => Array.from({ length: n }, (_, i) => { const [us, them] = gen(i); return { g: gid++, s: season, sc: `${Math.max(us, them)}-${Math.min(us, them)}`, o: us > them ? 'W' : us < them ? 'L' : 'T', opp: 900 + i, v: i % 2 ? '@' : 'vs', d: 'Nov 1' }; });
const SP = sport => (sport === 'wnba' ? 2026 : 2027);
const BASE = { nba: [112, 114], wnba: [82, 84], ncaam: [74, 76], ncaaw: [66, 68] };
/** a gathering: each side last season (nPrev games) and this (nCur), at a fixed net a game each — [last season's, this season's] */
const mkD = (sport, nPrev, nCur, o = {}) => {
  const s = SP(sport), pa = o.pa || [0, 0], ph = o.ph || [0, 0], [bA, bH] = BASE[sport];
  const g = (net, base) => i => [Math.round(base + net / 2 + (i % 3) - 1), Math.round(base - net / 2 + (i % 3) - 1)];
  const sched = { [A]: [...rows(nPrev, s - 1, g(pa[0], bA)), ...rows(nCur, s, g(pa[1], bA))], [H]: [...rows(nPrev, s - 1, g(ph[0], bH)), ...rows(nCur, s, g(ph[1], bH))] };
  const game = { id: 1, sport, season: s, seasonType: 'regularseason', status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: TM[A], homeTeam: TM[H], ...(o.game || {}) };
  return { game, live: !!o.live, stats: null, teamIds: [A, H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} },
    teamData: [{ team: TM[A] }, { games: [] }, TM[A], { team: TM[H] }, { games: [] }, TM[H]], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched, perTeam: {}, sums: {}, noShape: 1 }, posts: { posts: [] }, postComments: [], polls: [] };
};
const LIVE = { ncaam: { period: 2, periodName: '2nd', timeRemainingMinutes: 12, timeRemainingSeconds: 0, awayTeamScore: 40, homeTeamScore: 45 }, nba: { period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 66 } };
const NAMES = ['hoopsModel', 'HOOPS_PRE', 'HOOPS_MODEL', 'MARGIN_SD', 'levelOdds', 'blowChance', 'mdlKeep', 'mdlHoops', 'flSlim', 'flModel', 'flWords', 'cur'];
const S = load(NAMES, { settings: { minConf: 60, learn: true } });
const O = OLD ? load0(NAMES.filter(n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(OLD)), { settings: { minConf: 60, learn: true } }, { src: OLD }) : null;

// ── §1 the constants ──
T('§1 HOOPS_PRE: the NBA { bM 1, home 1.5 }, men\'s college { bM 1.25, pts 1 } — no WNBA or women\'s entry, no `pts` for the NBA', () => {
  const P = S.HOOPS_PRE || {}; return [P.nba && P.nba.bM === 1 && P.nba.home === 1.5 && !P.nba.pts && Object.keys(P.nba).length === 2 && P.ncaam && P.ncaam.bM === 1.25 && P.ncaam.pts === 1 && !P.wnba && !P.ncaaw, P];
});

// ── §2 the NBA: the home edge 1.5 where the margin is used ──
{
  const ds = [mkD('nba', 30, 12, { pa: [4, 1], ph: [-2, 3] }), mkD('nba', 30, 4, { pa: [1, 5], ph: [2, -2] }), mkD('nba', 30, 20, { pa: [0, 0], ph: [0, 0] })];
  const ms = ds.map(d => S.hoopsModel(d, 'nba'));
  T('§2a the NBA\'s margin before the tip is the points\' difference + 1.5', () => [ms.every(m => m && near(m.pre.margin, m.pre.h - m.pre.a + 1.5, 1e-9)), ms.map(m => m && [m.pre.margin, m.pre.h - m.pre.a])]);
  T('(guard) §2b the NBA\'s overtime points are levelOdds(that margin, 12) × 22', () => [ms.every(m => m && near(m.pre.otPts, S.levelOdds(m.pre.margin, S.MARGIN_SD.nba) * 22, 1e-12)), ms.map(m => m && m.pre.otPts)]);
  T('(guard) §2c the NBA\'s points before the tip carry no home edge: (its scoring + the other\'s allowing) / 2, as before', () => [ms.every(m => m && near(m.pre.a, (m.sides[0].f + m.sides[1].ag) / 2, 1e-12) && near(m.pre.h, (m.sides[1].f + m.sides[0].ag) / 2, 1e-12)), ms.map(m => m && [m.pre.a, m.pre.h])]);
  if (!O) noHistory(check, BASE_REF, '§2d–f the NBA against 1.70.5');
  else {
    const os = ds.map(d => O.hoopsModel(d, 'nba'));
    T('(guard) §2d the NBA\'s points, total and sides are 1.70.5\'s to the last digit', () => [ms.every((m, i) => m.pre.a === os[i].pre.a && m.pre.h === os[i].pre.h && m.pre.T === os[i].pre.T && JSON.stringify(m.sides) === JSON.stringify(os[i].sides)), ms.map((m, i) => [m.pre.a, os[i].pre.a])]);
    T('§2e …while the margin is 1.0 lower (2.5 → 1.5) and the overtime points moved', () => [ms.every((m, i) => near(os[i].pre.margin - m.pre.margin, 1, 1e-9) && m.pre.otPts !== os[i].pre.otPts), ms.map((m, i) => [m.pre.margin, os[i].pre.margin, m.pre.otPts, os[i].pre.otPts])]);
    const b = d => { const m = S.hoopsModel(d, 'nba'); return S.blowChance(d, 'nba', m); }, bo = d => { const m = O.hoopsModel(d, 'nba'); return O.blowChance(d, 'nba', m); };
    T('§2f the NBA\'s one-sided-game chance reads the new margin (the model\'s figure moved)', () => { const x = b(ds[0]), y = bo(ds[0]); return [x && y && Math.abs(x.blow.model - y.blow.model) > 1e-6, [x && x.blow.model, y && y.blow.model]]; });
    const dl = mkD('nba', 30, 12, { pa: [4, 1], ph: [-2, 3], live: true, game: LIVE.nba }), a = S.hoopsModel(dl, 'nba'), z = O.hoopsModel(dl, 'nba');
    // (1.79.0: the projected score in play is anchored — hoopsRest; no team box here: what is banked plus the pre-game points over what is left)
    T('§2g the NBA in play: the projected score is the score plus each side\'s own pre-game points over the share left — only its overtime points read the margin', () => { const l = 1 - a.live.share; return [near(a.live.a, 70 + l * a.pre.a, 1e-9) && near(a.live.h, 66 + l * a.pre.h, 1e-9) && a.live.otPts !== z.live.otPts, [a.live, z.live]]; });
  }
}

// ── §3 men's college: the points carry the margin ──
{
  const ds = [mkD('ncaam', 30, 12, { pa: [6, 2], ph: [-2, 8] }), mkD('ncaam', 30, 2, { pa: [4, 1], ph: [-2, 3] }), mkD('ncaam', 30, 20, { pa: [0, 0], ph: [0, 0] })];
  const ms = ds.map(d => S.hoopsModel(d, 'ncaam'));
  T('§3a men\'s points: h − a is the model\'s margin, a + h its total (pre.T)', () => [ms.every(m => m && near(m.pre.h - m.pre.a, m.pre.margin, 1e-9) && near(m.pre.a + m.pre.h, m.pre.T, 1e-9)), ms.map(m => m && [m.pre.a, m.pre.h, m.pre.margin, m.pre.T])]);
  T('(guard) §3b men\'s margin is the points-as-were difference × 1.25 + 3 (1.70.5\'s margin, unchanged)', () => [ms.every(m => m && near(m.pre.margin, (((m.sides[1].f + m.sides[0].ag) - (m.sides[0].f + m.sides[1].ag)) / 2) * 1.25 + 3, 1e-9)), ms.map(m => m && m.pre.margin)]);
  const kp = ms.map(m => S.mdlKeep(m, 'ncaam'));
  T('§3c the tiles\' model line keeps those points (mdlKeep\'s a / h): its h − a the model\'s margin', () => [kp.every((k, i) => k && near(k.a, Math.round(ms[i].pre.a * 1000) / 1000, 1e-12) && near(k.h, Math.round(ms[i].pre.h * 1000) / 1000, 1e-12) && Math.abs(k.h - k.a - ms[i].pre.margin) < 2e-3), kp]);
  const x = S.flSlim(ds[0], 'ncaam'), f = x && S.flModel('ncaam', { x, ok: 1 }, ds[0].game), w = f && S.flWords('ncaam', f, ['AWY', 'HOM']);
  const m0 = ms[0].pre, by = Math.round((m0.T + m0.margin) / 2) - Math.round((m0.T - m0.margin) / 2);
  T(`§3d the free look prices the reading's points and says the margin: "HOM by ${by}"`, () => [f && near(f.pre.a, ms[0].pre.a, 1e-9) && near(f.pre.h, ms[0].pre.h, 1e-9) && w && w.pre.includes(by > 0 ? `HOM by ${by}` : `AWY by ${-by}`), w && w.pre]);
  const dl = mkD('ncaam', 30, 12, { pa: [6, 2], ph: [-2, 8], live: true, game: LIVE.ncaam }), ml = S.hoopsModel(dl, 'ncaam');
  const mh = S.mdlHoops(S.mdlKeep(ml, 'ncaam'), dl.game, 'ncaam');
  T('§3e in play the rest is split from those points (hoopsRest): the away side\'s share (T − margin) / 2T (1.79.0: moved only by each side\'s own points a possession — no team box here: not at all)', () => {
    const dz = mkD('ncaam', 30, 12, { pa: [6, 2], ph: [-2, 8], live: true, game: { ...LIVE.ncaam, awayTeamScore: 40, homeTeamScore: 40 } }), mz = S.hoopsModel(dz, 'ncaam'), rA = mz.live.a - 40, rH = mz.live.h - 40;
    const want = (mz.pre.T - mz.pre.margin) / (2 * mz.pre.T);
    return [near(rA / (rA + rH), want, 1e-9), { got: rA / (rA + rH), want, margin: mz.pre.margin }];
  });
  T('(guard) §3f the tiles\' model between readings (mdlHoops on mdlKeep\'s rates) agrees with hoopsModel in play', () => [mh && Math.abs(mh.a - ml.live.a) < 0.01 && Math.abs(mh.h - ml.live.h) < 0.01, [mh, ml.live]]);
  if (!O) noHistory(check, BASE_REF, '§3g–i men\'s against 1.70.5');
  else {
    const os = ds.map(d => O.hoopsModel(d, 'ncaam'));
    T('(guard) §3g men\'s total, margin, overtime points and sides are 1.70.5\'s to the last digit', () => [ms.every((m, i) => m.pre.T === os[i].pre.T && m.pre.margin === os[i].pre.margin && m.pre.otPts === os[i].pre.otPts && m.pre.final === os[i].pre.final && JSON.stringify(m.sides) === JSON.stringify(os[i].sides)), ms.map((m, i) => [m.pre.T, os[i].pre.T, m.pre.margin, os[i].pre.margin])]);
    T('§3h …while the points moved: 1.70.5\'s h − a was not the margin', () => [ms.some((m, i) => Math.abs((os[i].pre.h - os[i].pre.a) - m.pre.margin) > 1) && ms.some((m, i) => Math.abs(m.pre.a - os[i].pre.a) > 0.5), ms.map((m, i) => [m.pre.a, os[i].pre.a, m.pre.h, os[i].pre.h])]);
    const ol = O.hoopsModel(dl, 'ncaam');
    T('§3i in play the projected margin moved toward the model\'s, the total from here the pre-game one over the share left (1.79.0; 1.70.5\'s had raw pace in it)', () => [near(ml.live.T, 85 + (1 - ml.live.share) * ml.pre.T, 1e-9) && Math.abs((ml.live.h - ml.live.a) - (ol.live.h - ol.live.a)) > 0.1, [ml.live, ol.live]]);
  }
}

// ── §4 guards: the WNBA and women's college as 1.70.5's to the last digit ──
if (!O) noHistory(check, BASE_REF, '§4 against 1.70.5');
else {
  for (const sp of ['wnba', 'ncaaw']) {
    const ds = [mkD(sp, 30, 2, { pa: [4, 1], ph: [-2, 3] }), mkD(sp, 30, 12, { pa: [1, 6], ph: [2, -4] }), mkD(sp, 30, 12, { live: true, game: { period: 2, periodName: '2nd', timeRemainingMinutes: 4, timeRemainingSeconds: 0, awayTeamScore: 30, homeTeamScore: 41 } })];
    // (1.79.0: `pace` kept beside the points, and the rest in play anchored — hoopsRest —: before the tip to the last digit, in play the score, the share and the expected rate)
    const slim = m => { const x = JSON.parse(JSON.stringify(m)); delete x.pre.pace; if (x.live) x.live = { f: x.live.f, share: x.live.share, sc: x.live.sc, sd: x.live.sd, ppmNow: x.live.ppmNow }; return JSON.stringify(x); };
    T(`(guard) §4 ${sp}: hoopsModel as 1.70.5's to the last digit (before the tip; in play all but the anchored rest)`, () => { const a = ds.map(d => slim(S.hoopsModel(d, sp))), b = ds.map(d => slim(O.hoopsModel(d, sp))); return [a.every((v, i) => v === b[i]), a.map((v, i) => v === b[i])]; });
  }
}

// ── §5 nothing new to Claude ──
const { V1790U, V18435 } = require('./_v1790'); // (V18435: the approved changes of 1.84.39 and later put back in the script itself — tests/v221_told_now_unit.js, v224_told_games_unit.js assert them)
if (!O) noHistory(check, BASE_REF, '§5 the briefing against 1.70.5');
else {
  const B1 = load0(['brief', 'cur'], { settings: { minConf: 60 } }, { src: V18435(require('fs').readFileSync(FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')) }), B0 = load0(['brief', 'cur'], { settings: { minConf: 60 } }, { src: OLD });
  const mask = t => String(t).replace(/[+−-]?\d+(?:\.\d+)?/g, '#');
  const sec = t => { const i = t.indexOf('# SCORING MODEL'); return i < 0 ? '' : t.slice(i, t.indexOf('\n#', i + 5) > 0 ? t.indexOf('\n#', i + 5) : undefined); };
  for (const sp of ['ncaam', 'nba']) for (const [nm, d] of [['pre-game', () => mkD(sp, 30, 6, { pa: [4, 1], ph: [-2, 3] })], ['in play', () => mkD(sp, 30, 6, { pa: [4, 1], ph: [-2, 3], live: true, game: LIVE[sp] })]]) {
    let x = '', y = ''; try { x = String(B1.brief(d())).replace(/\n\n# PERIOD SHARES \(basketball[\s\S]*?(?=\n\n# |\n# |$)/, ''); /* (1.70.12 (p): PERIOD SHARES taken out — tests/v17012p_payload_unit.js holds it) */ x = V1790U(x, sp); /* (1.79.0: the owner's approved wording items 1–3 put back — tests/v1790_payload_unit.js asserts them) */ } catch (e) { x = `threw ${e.message}`; } try { y = B0.brief(d()); } catch (e) { y = `threw ${e.message}`; }
    T(`(guard) §5 ${sp} ${nm}: the whole briefing's words are 1.70.5's (numbers masked), SCORING MODEL there in both`, () => [!!sec(x) && !!sec(y) && mask(x) === mask(y), { a: mask(sec(x)).slice(0, 300), b: mask(sec(y)).slice(0, 300) }]);
    T(`§5 ${sp} ${nm}: …and SCORING MODEL's figures moved (${sp === 'ncaam' ? 'the "Before tip" points' : 'the overtime points, the one-sided-game chance'})`, () => [sec(x) !== sec(y), sec(x).slice(0, 220)]);
  }
}
done();
