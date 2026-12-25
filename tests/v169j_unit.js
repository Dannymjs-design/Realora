// 1.69.0 (j) — the line a tile names at your bar held steady. The user, Dec 17 2026, DSU @ WIS: "And lines under it still goes up and
//   down. It went from under 150. To under 148 just back and forth making the user debating on what to choose. I don't like that". The
//   watcher of DSU @ WIS saw the Total tile's Under past the bar go 147.5 → 149.5 → 150.5 → 151.5 → 150.5 → 148.5 → 146.5 in 25 minutes.
//   Then the line named stayed while it was still at the bar (ladHold); 1.84.16 let it stay until 20 points under it; since 1.84.24 it is the
//   call (the owner, Dec 25 2026, "Yes to all eight": "A named line stays until it breaks"), nlStep / nlNow, checked in
//   tests/v203_call_unit.js. What 1.69.0 promised — no back and forth on the tiles — is checked here on the game he watched.
//   The games are made up in Real's shapes.
// Run: node tests/v169j_unit.js   (RP_FILE=<another copy of the script> runs it on that one: on 1.68.0, and on 1.84.16, the checks fail)
'use strict';
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load17, check, done } = require('./_script'), { nrLoad } = require('./_n1790'), load0 = nrLoad(load17); // (1.79.0 (R): the readout beside a tile's line read back in 1.70.12's words — tests/_n1790.js)
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:(?:function\\*?|const|let|var)\\s+${n}\\b|,\\s*${n}\\s*=)`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<svg[^]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };

const NM = { a: ['DSU', 'Delaware St', 'Delaware State Hornets'], h: ['WIS', 'Wisconsin', 'Wisconsin Badgers'] };
const gameAt = (m, s, a, h) => ({ id: 77, sport: 'ncaaw', season: 2027, status: 'inprogress', isClosed: false, awayTeamId: 2169, homeTeamId: 275, period: 3, periodName: '3', timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h,
  awayTeam: { id: 2169, sport: 'ncaaw', key: 'DSU', name: 'Delaware St' }, homeTeam: { id: 275, sport: 'ncaaw', key: 'WIS', name: 'Wisconsin' } });
const r = { at: Date.now() - 2 * 3600e3, ver: 'test', kind: 'pre', sport: 'ncaaw', label: 'DSU @ WIS', names: NM, frac: 1, fracRaw: 1, bar: 60, nr: 1, tb: 85, live: null,
  pred: { summary: 's', winner: { team: 'WIS', win_probability: 97 }, projected_points: { away: 50, home: 82 }, team_picks: [], player_props: [], player_projections: [], period_points: [], team_stats: [], market_reads: [], poll_picks: [] } };
const S = load(['cur', 'settings', 'ladTot', 'ladSpread', '~nlMemo'], { settings: { minConf: 60, totalsHigh: true } });
const see = (g, k) => { Object.assign(S.cur, { sport: 'ncaaw', key: 'ncaaw:77', gameId: 77, watch: { sport: 'ncaaw', id: 77 }, game: g, data: r, preds: { pre: r, live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now(), phase: 'done' }); return txt(S[k](r)?.html); };
// (WIS and DSU trade a run and a dry spell: the projected total goes up and down by several points, look by look)
const walk = [[9, 40, 24, 50], [9, 5, 24, 57], [8, 0, 24, 57], [7, 20, 29, 61], [6, 10, 29, 61], [5, 30, 33, 66], [4, 20, 33, 66], [3, 40, 37, 70], [2, 30, 37, 71]];
const at = re => (T0, i) => { const m = re.exec(T0); return m ? [m[1], +m[2]] : [null, null, T0.slice(0, 260), i]; };
{
  const un = walk.map(x => see(gameAt(...x), 'ladTot')).map(at(/Under (\d+\.5) (\d+)%(?:(?! \d+% ).)*?Named at/)), first = walk.map(x => { const Z = load(['cur', 'settings', 'ladTot'], { settings: { minConf: 60, totalsHigh: true } }); Object.assign(Z.cur, S.cur, { game: gameAt(...x) }); return (at(/Under (\d+\.5) (\d+)%(?:(?! \d+% ).)*?Named at/)(txt(Z.ladTot(r)?.html)))[0]; });
  T('1. the Total tile names one Under at the first look and it is the same line at every look after, whatever its chance does', () => [un[0][0] && un.every(x => x[0] === un[0][0]) && new Set(un.map(x => x[1])).size > 2, un]);
  T('2. …where naming the line afresh at every look, as before 1.69.0, would have given several', () => [new Set(first).size >= 3, first]);
  T('3. the row says when it was named and at what, and nothing moves out', () => { const h = see(gameAt(...walk[8]), 'ladTot'); return [/Named at 9:40, \d+%/.test(h) && !/moved out|no longer|the line past the/.test(h), h.slice(0, 400)]; });
  const sp = walk.map(x => see(gameAt(...x), 'ladSpread')).map(at(/WIS ([−+][\d.]+) (\d+)% Named at/));
  T('4. the Spread tile the same: one line, one side, all along', () => [sp[0][0] && sp.every(x => x[0] === sp[0][0]), sp]);
}
done();
