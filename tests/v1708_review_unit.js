// 1.70.8 review, round 1 — the fixes the adversarial review of the 1.70.8 merge (its "models" reviewer) asked for, each with a check that
// fails on the merge as reviewed (RP_FILE=<that copy>) and holds here. Made-up games in Real's shapes; nothing leaves the machine.
//   F4 — HOOPS_SEASON0 needs 3+ games in the season feed (1 or 2: no model, as before), and the free look then names that side with its count.
//   F5 — gridTier reads the conferences written out ("Mid-Eastern Athletic Conference", "Colonial Athletic Association", "Pioneer Football
//        League", "FCS Independents"…), "Pac 12", "B1G" and "MW"; a name on no list stays the unknown tier.
//   F6 — the combos draw college football's scoring plays from its drives, as the cards price them (the NFL's draws as 1.70.5's).
//   F9 — soccer: SOC_SHRINK_SIDE = SOC_SHRINK takes the 12-pull's own pair — 1.70.5 to the last digit.
//   F11 — the free look's no-model words name a side only when it is a reason there is no model.
// (F2's request paths are in tests/v1708_payload_unit.js, F7's pins in tests/v1708_cfb_unit.js B8, F8's in tests/v1705_replay_unit.js.)
//   node tests/v1708_review_unit.js   (RP_FILE=<another copy> runs it against that copy)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, o = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...(FILE && !o.src ? { file: FILE } : {}), ...o });
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const OLD_REF = '9a55bde', OLD = gitShow(OLD_REF); // (1.70.5 on main)

// ---------- F4 / F11 — women's college with a side Real lists none of
{
  const S = load(['hoopsModel', 'flSlim', 'flModel', 'flNoModelTxt', 'flKeys', 'brief', 'cur'], { settings: { minConf: 60 } });
  const SEASON = 2027, A = 30, H = 18;
  const game = { id: 7706, sport: 'ncaaw', season: SEASON, seasonType: 'regularseason', status: 'scheduled', dateTime: new Date(Date.now() + 3600e3).toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: { id: A, key: 'AWY', name: 'Aways' }, homeTeam: { id: H, key: 'HOM', name: 'Homes' }, period: 0, awayTeamScore: 0, homeTeamScore: 0 };
  const row = (s, us, them, v = 'vs') => ({ s, sc: us > them ? `${us}-${them}` : `${them}-${us}`, o: us > them ? 'W' : 'L', v });
  const homeRows = [row(SEASON, 80, 60), row(SEASON, 75, 70, '@'), row(SEASON, 90, 55), row(SEASON, 68, 71, '@'), row(SEASON, 85, 62)];
  const feed = G => ({ games: [], statsInfo: { games: G, season: SEASON, stats: [{ label: 'ppg', value: 98 }, { label: 'oppg', value: 57 }] } });
  const dOf = (schA, fA) => ({ game, teamIds: [A, H], flow: { sched: { [A]: schA, [H]: homeRows }, sums: {}, noShape: 1, perTeam: {} }, teamFeeds: [fA, feed(5)], deep: {}, extra: { pastTalk: {}, tags: {}, pbp: {} }, stats: null, key: [], feeds: [], players: { players: [] }, teamData: [{}, { games: [] }, {}, {}, { games: [] }, {}], posts: { posts: [] }, postComments: [], polls: [] });
  for (const G of [1, 2]) {
    const d = dOf([], feed(G)), m = S.hoopsModel(d, 'ncaaw');
    T(`F4 a side Real lists none of, its season feed ${G} game${G > 1 ? 's' : ''}: no model (1.70.8 as reviewed: a model on ${G})`, () => [m === null, m && m.sides && m.sides[0]]);
    let br = ''; try { br = S.brief(dOf([], feed(G))); } catch (e) { br = `threw ${e.message}`; }
    T(`F4 …and no SCORING MODEL in the briefing (${G})`, () => [!br.includes('# SCORING MODEL'), br.slice(0, 80)]);
    const x = S.flSlim(d, 'ncaaw'), w = x && S.flNoModelTxt ? S.flNoModelTxt('ncaaw', { x }, S.flKeys(x, game)) : '';
    T(`F4 the free look names that side with its count: "AWY … its season numbers count only ${G} game${G > 1 ? 's' : ''}"`, () => [new RegExp(`AWY has no finished game listed on Real this season, and its season numbers count only ${G} game`).test(w) && !/HOM/.test(w), w]);
  }
  const m3 = S.hoopsModel(dOf([], feed(3)), 'ncaaw');
  T('(guard) F4 a season feed of 3 games: the model on its numbers (listed 0)', () => [!!m3 && m3.sides[0].season === true && m3.sides[0].listed === 0 && m3.sides[0].n === 3, m3 && m3.sides[0]]);
  // F11 — a side with last season's games has a model of its own: never named; the side that is the reason is
  const x11 = { t: [A, H], s: SEASON, sch: { [A]: [], [H]: [[SEASON - 1, '70-60', 'W', 'vs'], [SEASON - 1, '65-60', 'W', '@']] }, fd: [null, null] };
  const w11 = S.flNoModelTxt ? S.flNoModelTxt('ncaaw', { x: x11 }, ['AWY', 'HOM']) : '';
  T('F11 the free look\'s no-model words name only the side that is a reason (AWY: nothing at all), never HOM with last season\'s games', () => [/AWY has no finished game on Real this season yet, and Real lists none from last season/.test(w11) && !/HOM/.test(w11), w11]);
  const xs = { t: [A, H], s: 2026, sch: { [A]: [[2025, '2-1', 'W', 'vs']], [H]: [[2025, '1-1', 'D', '@']] }, fd: null };
  const ws = S.flNoModelTxt ? S.flNoModelTxt('soccer', { x: xs }, ['AWY', 'HOM']) : 'none';
  T('F11 soccer early season, both sides with last season\'s matches only: neither named — 1.65.0\'s words', () => [!/AWY|HOM/.test(ws), ws]);
}

// ---------- F5 — gridTier's written-out names
{
  const S = load(['gridTier', 'GRID_UNK']);
  const want = { 'Mid-Eastern Athletic Conference': 2, 'Southwestern Athletic Conference': 2, 'Coastal Athletic Association': 2, 'Colonial Athletic Association': 2, 'Western Athletic Conference': 2,
    'Atlantic Sun Conference': 2, 'ASUN Conference': 2, 'Pioneer Football League': 2, PFL: 2, 'FCS Independents': 2, 'FCS Independent': 2, 'Big South Conference': 2, 'Missouri Valley Football Conference': 2,
    'Pac 12': 1, 'Pac-12 Conference': 1, 'Mountain West Conference': 1, 'C-USA': 1, 'Big Ten': 0, 'Big 12 Conference': 0, 'FBS Independents': 0, B1G: 0, MW: 1, 'Mid-American Conference': 1 };
  const bad = Object.entries(want).filter(([c, t]) => S.gridTier(c) !== t).map(([c, t]) => [c, t, S.gridTier(c)]);
  T(`F5 gridTier: the reviewer's ${Object.keys(want).length} written-out forms each read as its tier`, () => [!bad.length, bad]);
  const unk = ['Lone Star', 'GLIAC', 'PAC', 'Presidents\' Athletic Conference', 'Big Sky West', ''].map(c => [c, S.gridTier(c)]);
  const pac = ['Pacific-12', 'Pacific 12', 'Pacific-12 Conference', 'Pac-12 Conference'].map(c => [c, S.gridTier(c)]);
  T('R2.3 (round 2) "Pacific-12", "Pacific 12" and "Pac-12 Conference" are the rest of FBS (1)', () => [pac.every(([, t]) => t === 1), pac]);
  T('(guard) F5 …and a name on no list is still the unknown tier', () => [unk.every(([, t]) => t === S.GRID_UNK), unk]);
}

// ---------- F6 — the combos draw college football's scoring from its drives
{
  const S = load(['sgpScoreLayer', 'sideDist']), O = OLD ? load0(['sgpScoreLayer'], {}, { src: OLD }) : null;
  const sim = sport => ({ sport, seed: 12345, nrm: new Map(), prep: { base: { a: 0, h: 0, ra: 28, rh: 21, mode: 'reg', szA: null, szH: null, otF: 0.2, tieOk: false, fNow: 1 }, parts: { Pp: 4, jc: 0, w: { a: [0.25, 0.25, 0.25, 0.25], h: [0.25, 0.25, 0.25, 0.25] }, s: [0.25, 0.25, 0.25, 0.25] }, sd: { tot: 0, mar: 0 } } });
  const ms = a => { let m = 0; for (const x of a) m += x; m /= a.length; let v = 0; for (const x of a) v += (x - m) ** 2; return [m, Math.sqrt(v / a.length)]; };
  const card = (sp, x) => { const D = S.sideDist(sp, x); let m = 0, v = 0; for (const [k, p] of D) m += k * p; for (const [k, p] of D) v += p * (k - m) ** 2; return [m, Math.sqrt(v)]; };
  const L = S.sgpScoreLayer(sim('ncaaf')), [m, sd] = ms(L.reg[0]), [cm, csd] = card('ncaaf', 28);
  T(`F6 college football, a side at 28: the combos' simulated spread ${sd.toFixed(2)} is the card's ${csd.toFixed(2)} (the drives; the Poisson's ~13.1 before)`, () => [Math.abs(sd - csd) < 0.25 && Math.abs(m - cm) < 0.3, { sim: [m, sd], card: [cm, csd] }]);
  { const L2 = S.sgpScoreLayer(sim('nfl')), [m2, sd2] = ms(L2.reg[0]), [cm2, csd2] = card('nfl', 28); T(`F6 the NFL, a side at 28: the combos' simulated spread ${sd2.toFixed(2)} is the card's ${csd2.toFixed(2)} (its drives too, since football's own clock)`, () => [Math.abs(sd2 - csd2) < 0.25 && Math.abs(m2 - cm2) < 0.3, { sim: [m2, sd2], card: [cm2, csd2] }]); }
  if (!O) noHistory(check, OLD_REF, 'F6 the NFL\'s draws against 1.70.5');
  else {
    const a = load0(['sgpScoreLayer'], {}, { src: require('./_fbc').noFb(SRC) }).sgpScoreLayer(sim('nfl')) /* (football's own clock taken out: its drives and mix) */, b = O.sgpScoreLayer(sim('nfl')), same = [0, 1].every(s => a.reg[s].every((v, i) => v === b.reg[s][i]) && a.fin[s].every((v, i) => v === b.fin[s][i]));
    T('(guard) F6 the NFL\'s draws are 1.70.5\'s, draw for draw (the same seeds)', () => [same, [a.reg[0][0], b.reg[0][0]]]);
  }
}

// ---------- R2.1 (round 2) — the combos' college-football draw no slower than 1.70.5's Poisson draw (the same process, builds alternating,
// medians; a generous ratio — the build as round 1 left it ran 1.33×, a table built for every overtime draw and a scan from 0)
if (!OLD) noHistory(check, OLD_REF, 'R2.1 the combos\' speed against 1.70.5');
else {
  const S = load(['sgpScoreLayer']), O = load0(['sgpScoreLayer'], {}, { src: OLD });
  const sim = i => ({ sport: 'ncaaf', seed: i, nrm: new Map(), prep: { base: { a: 0, h: 0, ra: 24 + i * 1e-3, rh: 31, mode: 'reg', szA: null, szH: null, otF: 0.2, tieOk: false, fNow: 1 }, parts: { Pp: 4, jc: 0, w: { a: [0.25, 0.25, 0.25, 0.25], h: [0.25, 0.25, 0.25, 0.25] }, s: [0.25, 0.25, 0.25, 0.25] }, sd: { tot: 0, mar: 0 } } });
  const tn = [], to = [], med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
  for (let i = 0; i < 50; i++) for (const [X, t] of i % 2 ? [[S, tn], [O, to]] : [[O, to], [S, tn]]) { const t0 = process.hrtime.bigint(); X.sgpScoreLayer(sim(i)); if (i >= 10) t.push(Number(process.hrtime.bigint() - t0) / 1e6); }
  const r = med(tn) / med(to);
  T(`R2.1 a college-football combo build at most 1.15× 1.70.5's (median ${med(tn).toFixed(1)} ms against ${med(to).toFixed(1)} ms: ${r.toFixed(2)}×)`, () => [r <= 1.15, r]);
}

// ---------- F9 — soccer at SOC_SHRINK_SIDE = 12: 1.70.5 to the last digit
if (!OLD) noHistory(check, OLD_REF, 'F9 soccer against 1.70.5');
else {
  const N = load(['goalsModel'], {}, { src: SRC.replace(/const SOC_SHRINK_SIDE = \d+;/, 'const SOC_SHRINK_SIDE = 12;') }), B = load0(['goalsModel'], {}, { src: OLD });
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const mk = () => { const n = 1 + Math.floor(rnd() * 20); return Array.from({ length: n }, () => { const us = Math.floor(rnd() * (rnd() < 0.1 ? 9 : 4)), th = Math.floor(rnd() * 4); return { s: 2026, sc: `${Math.max(us, th)}-${Math.min(us, th)}`, o: us > th ? 'W' : us < th ? 'L' : 'D', v: rnd() < 0.5 ? 'vs' : '@' }; }); };
  let diff = 0, n = 0, ex = null;
  for (let k = 0; k < 2000; k++) { const d = { game: { id: 1, season: 2026, awayTeamId: 1, homeTeamId: 2 }, teamIds: [1, 2], flow: { sched: { 1: mk(), 2: mk() } }, deep: {}, extra: {} }; const a = N.goalsModel(d), b = B.goalsModel(d); n++; if (JSON.stringify(a.pre) !== JSON.stringify(b.pre)) { diff++; ex = ex || [a.pre.a, b.pre.a]; } }
  T(`F9 soccer with the side pull at 12: ${n} random games, the pre-game model bit for bit 1.70.5's`, () => [diff === 0, { diff, ex }]);
}
done();
