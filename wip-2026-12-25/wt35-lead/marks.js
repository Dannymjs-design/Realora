'use strict';
// Minute by minute: this season's finished NBA games to Dec 23 (Real's own final boxes in the backfill, read only), their score at every
// minute mark (the box's scrub frames), each priced through the script's OWN liveBase from a reading that says the script's own pre-game
// points. A check of the curve's shape between the quarters' ends — nothing is fitted on it.   node marks.js <script> <out.json>
process.env.TZ = 'UTC';
const fs = require('fs'), zlib = require('zlib'), S0 = '/tmp/claude-0/s/146292039528/scratchpad', WT = S0 + '/r5/wt35-lead', { load } = require(WT + '/tests/_script.js');
const [file, outF] = process.argv.slice(2), H = new Set((g => Array.isArray(g) ? g : Object.keys(g))(JSON.parse(fs.readFileSync(S0 + '/r13/data/HOLDOUT.json')).sports.nba.games).map(String));
const S = load(['cur', 'liveBase', 'trackPick', 'isLive'], { settings: { minConf: 60, learn: true, totalsHigh: true, saver: true } }, { src: fs.readFileSync(file, 'utf8'), saver: true });
const P = JSON.parse(fs.readFileSync(S0 + '/r13/data/pre_nba.json')).games, D = S0 + '/r13/data/work/bf/games/nba/', out = []; let bad = 0, nof = 0;
const ord = ['', '1st', '2nd', '3rd', '4th'];
for (const id of Object.keys(P)) {
  if (H.has(id)) throw new Error('a shut game: ' + id); const f = D + id + '.stats.json.gz'; if (!fs.existsSync(f)) { nof++; continue; }
  const j = JSON.parse(zlib.gunzipSync(fs.readFileSync(f))), fr = ((j.stats && j.stats.differential && j.stats.differential.scrubFrames) || []).map(x => [+x.x, +x.awayScore, +x.homeScore]), g = P[id];
  const tb = j.gameBoxScore && j.gameBoxScore.teamBoxScores, pr = ((j.gameBoxScore && j.gameBoxScore.periods) || []).map(x => [+x.awayTeamScore, +x.homeTeamScore]);
  if (fr.length !== 49 || pr.length < 4) { bad++; continue; }
  // the frames must say what the box's own quarters say at the four breaks (a frame of an overtime game spans its overtime: left out)
  let ok = true; for (let q = 1; q <= 4; q++) { const a = pr.slice(0, q).reduce((s, x) => s + x[0], 0), h = pr.slice(0, q).reduce((s, x) => s + x[1], 0); if (fr[q * 12][1] !== a || fr[q * 12][2] !== h) ok = false; } if (!ok || Math.abs(fr[1][0] - 1 / 48) > 0.002) { bad++; continue; }
  const T = g.T, m = g.M, rec = { sport: 'nba', kind: 'pre', at: Date.parse(g.t + ':00Z') - 3.6e6, ver: '1.84.52', om: { v: 1 }, names: { away: 'AWY', home: 'HOM' }, tb: 85, frac: 1, fracRaw: 1, pred: { projected_points: { away: (T - m) / 2, home: (T + m) / 2 }, winner: { team: m >= 0 ? 'HOM' : 'AWY', win_probability: 60 }, team_picks: [], player_props: [] } };
  const row = { id, t: g.t, T, m, fT: g.fT, fM: g.fM, reg: [fr[48][1], fr[48][2]], n: g.n, v: [] };
  for (let k = 0; k < 48; k++) {
    const per = Math.floor(k / 12) + 1, left = 12 - (k % 12), G = { id: +id, status: 'inprogress', isClosed: false, season: 2027, seasonType: 'regularseason', dateTime: g.t + ':00.000Z', period: per, periodName: `${ord[per]} Quarter`, timeRemainingMinutes: left, timeRemainingSeconds: 0, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'AWY', name: 'Away' }, homeTeam: { id: 2, key: 'HOM', name: 'Home' }, awayTeamScore: fr[k][1], homeTeamScore: fr[k][2] };
    Object.assign(S.cur, { sport: 'nba', key: `nba:${id}`, gameId: id, game: G, gameAt: Date.now(), watch: { id, sport: 'nba' }, preds: { pre: rec }, data: rec, phase: 'done', liveBox: [], liveTeamBox: [], liveInjuries: [], livePeriods: [], boxAt: Date.now() });
    const b = S.liveBase(rec, G, {}); if (!b) { row.v.push(null); continue; }
    const ML = S.trackPick({ market: 'Moneyline', pick: 'HOM', team: 'HOM', counts: 'score', confidence: 50, reason: '' }, false, rec, G, [], {});
    row.v.push([fr[k][1], fr[k][2], +(fr[k][2] + b.rh - fr[k][1] - b.ra).toFixed(4), +(b.ra + b.rh).toFixed(4), ML ? +ML.p.toFixed(5) : null]);
  }
  // the last two minutes from the feed where there is one: not needed here (minute marks alone)
  out.push(row);
}
fs.writeFileSync(outF, JSON.stringify(out)); console.log(out.length, 'games ·', bad, 'left out (overtime, or frames that are not its quarters) ·', nof, 'with no box');
