// 1.70.8 cfb — college football: (A) a conference on no list is an explicit unknown tier with neutral figures, never FCS (1.70.5 read
// every unlisted name as FCS, and a side's own empty conference as Power 4); (B) the winner's chance before the game was too flat — each
// side's scoring plays now come from its drives (a binomial over the drives still to come, GRID_Q), never the Poisson's, the NFL's untouched.
// Made-up games in Real's shapes (no answer of Real's is kept here). Every check fails on 1.70.5 (RP_FILE=<base>: a name the copy lacks makes
// its checks fail, never the file stop) but the "(guard)" ones, which hold on both.
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const { gitShow, noHistory } = require('./_git');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, o = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, o.src ? o : FILE ? { file: FILE } : {});
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

const NAMES = ['cur', 'trackPick', 'flSlim', 'flModel', 'gridModel', 'gridTier', 'GRID_MODEL', 'GRID_UNK', 'GRID_Q', 'sideDist'];
const S = load(NAMES, { settings: { minConf: 60 } });

const conf = c => (c === undefined ? {} : { conference: c });
const game0 = (ca, ch, x = {}) => ({ id: 902, sport: 'ncaaf', season: 2026, seasonType: 'regularseason', status: 'scheduled', awayTeamId: 21, homeTeamId: 22, awayTeam: { id: 21, key: 'AWY', name: 'Away', ...conf(ca) }, homeTeam: { id: 22, key: 'HOM', name: 'Home', ...conf(ch) }, awayTeamScore: 0, homeTeamScore: 0, period: 1, ...x });
const row = (s, us, them, v = 'vs', oc = null) => ({ s, sc: `${us}-${them}`, o: us > them ? 'W' : us < them ? 'L' : 'T', v, oc });
const sched = (n, us, them, oc = null, season = 2026) => Array.from({ length: n }, (_, i) => row(season, us, them, i % 2 ? '@' : 'vs', oc));
const model = (g, sa, sh) => S.gridModel({ game: g, teamIds: [21, 22], flow: { sched: { 21: sa, 22: sh } }, teamFeeds: [null, null] }, 'ncaaf');

// A — the tier
T('A1 gridTier: a name on no list (a Division II conference, "Lone Star") is the unknown tier, never FCS', () => [S.gridTier('Lone Star') === S.GRID_UNK && S.GRID_UNK !== 2, `Lone Star → ${S.gridTier('Lone Star')}, GRID_UNK ${S.GRID_UNK}`]);
T('A2 gridTier: an empty, blank or absent conference is the unknown tier', () => { const v = ['', '  ', null, undefined].map(c => S.gridTier(c)); return [S.GRID_UNK != null && v.every(x => x === S.GRID_UNK), JSON.stringify(v)]; });
T('A3 gridTier: an FCS name is FCS by its own list — "Big Sky", "SWAC", "MVFC", "FCS Ind.", "Coastal Athletic" — and a name beside them on no list is not', () => {
  const f = ['Big Sky', 'SWAC', 'MVFC', 'FCS Ind.', 'Coastal Athletic', 'Southern Conference'].map(c => S.gridTier(c));
  return [f.every(x => x === 2) && S.gridTier('GLIAC') !== 2 && S.gridTier('PAC') !== 2, `${JSON.stringify(f)} · GLIAC ${S.gridTier('GLIAC')} · PAC ${S.gridTier('PAC')}`];
});
T('A4 gridTier: an FBS name written out — "Big Ten Conference", "Atlantic Coast Conference", "the Mountain West", "American Athletic" — keeps its tier', () => {
  const v = { 'Big Ten Conference': 0, 'Atlantic Coast Conference': 0, 'Southeastern Conference': 0, 'the Mountain West': 1, 'American Athletic Conference': 1, 'Sun Belt Conference': 1 };
  const got = Object.fromEntries(Object.keys(v).map(k => [k, S.gridTier(k)])); return [Object.entries(v).every(([k, t]) => got[k] === t), JSON.stringify(got)];
});
T('A5 (guard) gridTier: Real\'s own words keep their tiers — SEC / Big 10 / Big 12 / ACC / FBS Ind. Power 4, AAC / MWC / CUSA / MAC / Sun Belt / Pac-12 the rest of FBS', () => {
  const p4 = ['SEC', 'Big 10', 'Big 12', 'ACC', 'FBS Ind.'].map(c => S.gridTier(c)), g5 = ['AAC', 'MWC', 'CUSA', 'MAC', 'Sun Belt', 'Pac-12'].map(c => S.gridTier(c));
  return [p4.every(x => x === 0) && g5.every(x => x === 1), `${p4} | ${g5}`];
});
T('A6 GRID_MODEL.ncaaf: the unknown tier\'s figures are neutral — no offset (0, 0)', () => { const M = S.GRID_MODEL.ncaaf; return [S.GRID_UNK != null && M.tO[S.GRID_UNK] === 0 && M.tD[S.GRID_UNK] === 0, `tO ${M.tO} · tD ${M.tD}`]; });
T('A7 gridModel: a side with no conference of its own is the unknown tier (1.70.5: Power 4)', () => {
  const r = sched(8, 30, 20, 'SEC'), m = model(game0(null, 'SEC'), r, r);
  return [m && m.sides[0].tier === S.GRID_UNK && m.sides[1].tier === 0, JSON.stringify(m && m.sides.map(s => s.tier))];
});
T('A8 gridModel: a result against an opponent of an unknown conference is read at the league\'s level — between an FCS and a Power 4 opponent', () => {
  const at = oc => model(game0('SEC', 'SEC'), sched(8, 35, 14, oc), sched(8, 28, 21, 'SEC'));
  const u = at('Lone Star'), f = at('Big Sky'), p = at('SEC');
  return [u && f && p && u.pre.a < p.pre.a && u.pre.a > f.pre.a + 0.5, `away projected: vs unknown ${u && u.pre.a.toFixed(2)} · vs FCS ${f && f.pre.a.toFixed(2)} · vs Power 4 ${p && p.pre.a.toFixed(2)}`];
});
T('A9 the free look agrees with the screen: flSlim → flModel on a game whose conferences are unknown / empty gives gridModel\'s numbers', () => {
  const g = game0('Lone Star', ''), sa = sched(9, 31, 17, 'GLIAC'), sh = sched(9, 24, 24, null), d = { game: g, teamIds: [21, 22], flow: { sched: { 21: sa, 22: sh } }, teamFeeds: [null, null], extra: {} };
  const m = S.gridModel(d, 'ncaaf'), x = S.flSlim(d, 'ncaaf'), f = x && S.flModel('ncaaf', { x, ok: 1 }, { ...g, awayTeam: { id: 21, key: 'AWY' }, homeTeam: { id: 22, key: 'HOM' } });
  return [m && f && Math.abs(m.pre.margin - f.pre.margin) < 1e-9 && Math.abs(m.pre.T - f.pre.T) < 1e-9 && m.sides[0].tier === S.GRID_UNK && m.sides[1].tier === S.GRID_UNK, `screen ${m && m.pre.margin.toFixed(3)} / ${m && m.pre.T.toFixed(3)} · free look ${f && f.pre.margin.toFixed(3)} / ${f && f.pre.T.toFixed(3)} · tiers ${m && m.sides.map(s => s.tier)}`];
});

// B — the scoring plays by drives
const mass = D => [...D.values()].reduce((a, p) => a + p, 0), meanOf = D => [...D].reduce((a, [x, p]) => a + x * p, 0), varOf = D => { const m = meanOf(D); return [...D].reduce((a, [x, p]) => a + (x - m) ** 2 * p, 0); };
T('B1 sideDist (college football): a side\'s points carry their whole chance and their mean exactly, even a 55-point side (1.70.5\'s Poisson stopped at 14 plays)', () => {
  const r = [1, 8, 27, 42, 55].map(e => { const D = S.sideDist('ncaaf', e); return [e, mass(D), meanOf(D)]; });
  return [r.every(([e, m, mu]) => Math.abs(m - 1) < 1e-9 && Math.abs(mu - e) < 1e-6), r.map(([e, m, mu]) => `${e}: mass ${m.toFixed(6)} mean ${mu.toFixed(4)}`).join(' · ')];
});
T('B2 sideDist (college football): a side\'s spread at 27 expected is its drives\' — about 10.5–12, never the Poisson\'s 12.8', () => { const sd = Math.sqrt(varOf(S.sideDist('ncaaf', 27))); return [sd > 10.5 && sd < 12, `sd ${sd.toFixed(2)}`]; });
T('B3 (guard) sideDist (college football): smooth in the rate — no step as the drives cross a whole number', () => {
  let mx = 0, prev = null; for (let e = 20; e <= 24; e += 0.01) { const P = 1 - [...S.sideDist('ncaaf', e)].filter(([x]) => x <= 21).reduce((a, [, p]) => a + p, 0); if (prev != null) mx = Math.max(mx, Math.abs(P - prev)); prev = P; }
  return [mx < 0.002, `largest step in P(more than 21) per 0.01 point: ${mx.toFixed(5)}`];
});
const kick = (a, h) => {
  const G = game0('SEC', 'SEC', { status: 'In Progress', isLive: true, timeRemainingMinutes: 15, timeRemainingSeconds: 0 });
  const rec = { sport: 'ncaaf', label: 'AWY @ HOM', kind: 'pre', at: Date.now() - 3600000, ver: '1.70.5', names: { a: ['AWY'], h: ['HOM'] }, tb: 85, frac: 1, fracRaw: 1, pred: { projected_points: { away: a, home: h }, winner: { team: 'HOM', win_probability: 60 }, team_picks: [], player_props: [] } };
  Object.assign(S.cur, { sport: 'ncaaf', key: 'ncaaf:902', gameId: 902, game: G, gameAt: Date.now(), watch: { id: 902, sport: 'ncaaf' }, preds: { pre: rec }, data: rec, phase: 'done', liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: [] });
  return S.trackPick({ market: 'Moneyline', pick: 'HOM', team: 'HOM', counts: 'score', confidence: 50, reason: '' }, false, rec, G, [], {});
};
T('B4 the Winner tile at kick-off: HOM projected 14 ahead (34–20) is 80–84% — the margin priced at the drives\' spread, about 15–16 (1.70.5: 78%, the Poisson\'s 18)', () => { const t = kick(20, 34); return [t && t.p > 0.8 && t.p < 0.84, `p ${t && t.p.toFixed(4)}`]; });
T('B5 (guard) the Winner tile at kick-off: two even sides are an even chance', () => { const t = kick(27, 27); return [t && Math.abs(t.p - 0.5) < 0.005, `p ${t && t.p.toFixed(4)}`]; });
T('B6 GRID_Q is football\'s (college since 1.70.8, the NFL since football\'s own clock): the NHL and soccer keep the Poisson', () => [S.GRID_Q && S.GRID_Q.ncaaf && !S.GRID_Q.nhl && !S.GRID_Q.soccer, JSON.stringify(S.GRID_Q)]);

// (guard) the NFL's numbers are 1.70.5's to the last digit
const BASE = '9a55bde', bsrc = gitShow(BASE);
if (!bsrc) noHistory(check, BASE, 'the NFL against 1.70.5');
else {
  const B = load0(['sideDist', 'gridModel', 'GRID_MODEL'], { settings: { minConf: 60 } }, { src: bsrc });
  T('B7 (guard) the NFL\'s points from here — football\'s own clock taken out — and its model are 1.70.5\'s, to the last digit', () => {
    const N = load0(['sideDist'], { settings: { minConf: 60 } }, { src: require('./_fbc').noFb(SRC) });
    let mx = 0; for (const e of [0.4, 3, 10.5, 21, 24.7, 31, 45]) { const x = N.sideDist('nfl', e), y = B.sideDist('nfl', e); for (const k of new Set([...x.keys(), ...y.keys()])) mx = Math.max(mx, Math.abs((x.get(k) || 0) - (y.get(k) || 0))); }
    const g = { ...game0(), sport: 'nfl', awayTeam: { id: 21, key: 'AWY', conference: 'AFC' }, homeTeam: { id: 22, key: 'HOM', conference: 'NFC' } }, d = { game: g, teamIds: [21, 22], flow: { sched: { 21: sched(9, 27, 20, 'NFC'), 22: sched(9, 20, 23, '') } }, teamFeeds: [null, null] };
    const a = S.gridModel(d, 'nfl'), b = B.gridModel(d, 'nfl');
    return [mx === 0 && JSON.stringify(a) === JSON.stringify(b), `sideDist max |diff| ${mx} · gridModel same ${JSON.stringify(a) === JSON.stringify(b)}`];
  });
}
// (1.70.8 review, finding 7) college football's "End 4th" level, pinned: tests/v1703a_unit.js §7 leaves college football out of its 1.70.2
// comparison since the drives price its overtime too; these are 1.70.8's own prices at 24-24 "End 4th" (1.70.5: HOM +3.5 .6766, Over 55.5 .6655)
{
  const P = load(['cur', 'trackPick', 'bpMem'], { settings: { minConf: 60, totalsHigh: true, learn: true, open: true } });
  const g = { id: 24911, sport: 'ncaaf', season: 2026, seasonType: 'regularseason', status: 'inprogress', isClosed: false, dateTime: new Date(Date.now() - 2.2 * 3600e3).toISOString(), awayTeamId: 30, homeTeamId: 18, awayTeam: { id: 30, key: 'AWY', name: 'Aways' }, homeTeam: { id: 18, key: 'HOM', name: 'Homes' }, period: 4, periodName: 'End 4th', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 24, homeTeamScore: 24, display: { isClutchTime: false } };
  const rec = { at: Date.now() - 3 * 3600e3, ver: 'test', kind: 'pre', sport: 'ncaaf', label: 'AWY @ HOM', names: { a: ['AWY', 'Aways'], h: ['HOM', 'Homes'] }, frac: 1, fracRaw: 1, bar: 60, live: null, pred: { summary: 's', winner: { team: 'HOM', win_probability: 55, projected_score: 'x' }, projected_points: { away: 24, home: 24 }, team_picks: [], player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] } };
  const pr = t => { try { P.bpMem.clear(); } catch { /* none */ } Object.assign(P.cur, { sport: 'ncaaf', key: 'ncaaf:24911', gameId: 24911, watch: { sport: 'ncaaf', id: 24911 }, game: g, gameAt: Date.now(), liveBox: [], boxAt: Date.now(), livePeriods: [], liveTeamBox: [], phase: 'done', preds: { pre: rec }, data: rec, finalBox: null }); const st = P.trackPick(t, false, rec, g, [], {}); return st ? st.p : NaN; };
  const ml = pr({ market: 'Moneyline', pick: 'HOM', team: 'HOM', counts: 'score' }), sp = pr({ market: 'Spread', pick: 'HOM +3.5', team: 'HOM', counts: 'score' }), ov = pr({ market: 'Total Points', pick: 'Over 55.5', team: 'game', counts: 'score' });
  T('(guard) B8 college football 24-24 "End 4th": the moneyline an even chance', () => [Math.abs(ml - 0.5) < 1e-9, ml]);
  T('B8 …"HOM +3.5" 0.6763 and "Over 55.5" 0.6842 — the overtime by the drives, at football\'s own mix of plays and q (0.6817 and 0.7033 before them; 1.70.5: 0.6766, 0.6655)', () => [Math.abs(sp - 0.67632) < 5e-5 && Math.abs(ov - 0.6842) < 5e-5, [sp, ov]]);
}
done();
