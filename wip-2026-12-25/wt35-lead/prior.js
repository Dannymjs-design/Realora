'use strict';
// Each public game's own pre-game number from the SCRIPT'S hoopsModel, on lists of games that ended before the start (Real's schedule shape).
// A side with under 3 games this season is topped up from last season's newest: for 2026-27 those lie in the shut months, so there the two
// averages come from P3's as-of file, written before the months were shut (P3 checked its averages against the script's own on all 4,131 games).
//   node prior.js <nba|wnba> <out.json> [--file=script]
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path'), WT = '/tmp/claude-0/s/146292039528/scratchpad/r5/wt35-lead', { load } = require(WT + '/tests/_script.js');
const [lg, outF] = process.argv.slice(2), file = (process.argv.find(a => a.startsWith('--file=')) || '').slice(7) || '/tmp/claude-0/s/146292039528/scratchpad/r13/build/base18452.js';
const S = load(['hoopsModel', 'mdlKeep'], { settings: { minConf: 60, learn: true } }, { src: fs.readFileSync(file, 'utf8') });
const G = require('./games').load(lg), by = {};
for (const g of G) { const B = by[g.season] ||= {}; (B[g.H] ||= []).push({ g, us: g.hs, them: g.as, home: 1, opp: g.A }); (B[g.A] ||= []).push({ g, us: g.as, them: g.hs, home: 0, opp: g.H }); }
const before = (s, t, at) => ((by[s] || {})[t] || []).filter(x => x.g.t < at - 2.5 * 3600e3);
const FEAT = new Map(JSON.parse(fs.readFileSync(`/tmp/claude-0/s/146292039528/scratchpad/r6/pair/p3/work/feat_${lg}.json`, 'utf8')).filter(r => !require('./games').shut(lg, r.day)).map(r => [r.id, r]));
const item = (x, s) => ({ g: +x.g.id, s, sc: `${Math.max(x.us, x.them)}-${Math.min(x.us, x.them)}`, o: x.us > x.them ? 'W' : 'L', opp: +x.opp, v: x.home ? 'vs' : '@', d: 'Nov 1' });
const OPEN = { nba: 2026, wnba: 2025 }[lg]; // (the season whose end is shut: a list topped up from it can't be made here)
const out = [], c = { script: 0, p3: 0, none: 0, diff: 0, max: 0, maxM: 0 };
for (const g of G) {
  const cur = [before(g.season, g.A, g.t), before(g.season, g.H, g.t)], short = cur.some(x => x.length < 3), F = FEAT.get(g.id); let P = null, src = 'script';
  if (short && g.season - 1 === OPEN) { if (F) { const eA = (F.a.f + F.h.ag) / 2, eH = (F.h.f + F.a.ag) / 2; P = { a: eA, h: eH, margin: eH - eA + { nba: 1.5, wnba: 2.5 }[lg], otPts: null }; src = 'p3'; } }
  else {
    const prev = [((by[g.season - 1] || {})[g.A] || []), ((by[g.season - 1] || {})[g.H] || [])], sched = { [g.A]: [...prev[0].map(x => item(x, g.season - 1)), ...cur[0].map(x => item(x, g.season))], [g.H]: [...prev[1].map(x => item(x, g.season - 1)), ...cur[1].map(x => item(x, g.season))] };
    const TM = id => ({ id, key: 'T' + id, name: 'T' + id }), game = { id: +g.id, sport: lg, season: g.season, seasonType: 'regularseason', status: 'scheduled', dateTime: new Date(g.t).toISOString(), awayTeamId: g.A, homeTeamId: g.H, awayTeam: TM(g.A), homeTeam: TM(g.H) };
    const m = S.hoopsModel({ game, live: false, stats: null, teamIds: [g.A, g.H], deep: {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, tags: {}, pbp: {} }, teamData: [{}, { games: [] }, {}, {}, { games: [] }, {}], teamFeeds: [{ games: [] }, { games: [] }], flow: { sched, perTeam: {}, sums: {}, noShape: 1 }, posts: { posts: [] }, postComments: [], polls: [] }, lg);
    if (m) P = { a: m.pre.a, h: m.pre.h, margin: m.pre.margin, otPts: m.pre.otPts };
  }
  if (!P) { c.none++; continue; } c[src]++;
  if (F && src === 'script') { const d = Math.abs(F.T0 - (P.a + P.h)), e = Math.abs(F.m0 - P.margin); c.max = Math.max(c.max, d); c.maxM = Math.max(c.maxM, e); if (d > 1e-6 || e > 1e-6) c.diff++; }
  out.push({ id: g.id, day: g.day, t: g.t, s: g.season, ab: g.ab, a: +P.a.toFixed(5), h: +P.h.toFixed(5), mg: +P.margin.toFixed(5), n: cur.map(x => x.length), src, qa: g.qa, qh: g.qh, fa: g.as, fh: g.hs, ot: g.ot, neu: g.neu });
}
fs.writeFileSync(outF, JSON.stringify(out)); console.log(lg, out.length, 'rows', JSON.stringify(c), Object.entries(out.reduce((o, r) => (o[r.s] = (o[r.s] || 0) + 1, o), {})).map(x => x.join(': ')).join(' · '));
