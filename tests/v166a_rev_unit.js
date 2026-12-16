// 1.66.0 (a)'s review: the bench note's minutes and garbage time's start (helpers from v166a_unit.js; made-up data)
process.env.TZ = 'UTC';
const fs = require('fs'), path = require('path');
const { load: load0, check, done } = require('./_script');
const FILE = process.env.RP_FILE || undefined;
const SRC = fs.readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
const has = n => new RegExp(`(?:function\\*?|const|let|var)\\s+${n}\\b`).test(SRC);
const load = (names, store = {}, opts = {}) => load0(names.filter(n => has(n.replace(/^~/, ''))), store, { ...opts, ...(FILE ? { file: FILE } : {}) });
const txt = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
/** A check whose body may throw (a name the copy lacks): a throw is WRONG, with its message. f → [ok, got]. */
const T = (what, f) => { let r; try { r = f(); } catch (e) { return check(what, false, `threw: ${e && e.message}`); } check(what, !!r[0], r[1]); };
const mkEl = () => { const el = { _h: '', kids: new Map(), style: {}, dataset: {}, scrollTop: 0, offsetHeight: 44, get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.kids = new Map(); },
  addEventListener() {}, appendChild() {}, remove() {}, contains: () => true, querySelectorAll: () => [], querySelector(sel) { if (!this.kids.has(sel)) this.kids.set(sel, mkEl()); return this.kids.get(sel); } }; return el; };
const stubDoc = () => { const root = mkEl(); return { createElement: () => ({ attachShadow: () => root, remove() {} }), documentElement: { contains: () => false, appendChild() {} } }; };

// ── the made-up game: AWY @ HOM, women's college (four 10-minute quarters) ──
const GID = 7101, A = 11, H = 22, NM = { a: ['AWY', 'Away U', 'Away University'], h: ['HOM', 'Home U', 'Home University'] };
const DT = '2026-12-20T18:00:00.000Z';
const game = (per, mm, ss, a, h, x = {}) => ({ id: GID, sport: 'ncaaw', season: 2027, status: 'inprogress', isClosed: false, dateTime: DT, awayTeamId: A, homeTeamId: H, awayTeam: { id: A, key: 'AWY', name: 'Away U' }, homeTeam: { id: H, key: 'HOM', name: 'Home U' }, period: per, periodName: ['', '1st', '2nd', '3rd', '4th'][per], timeRemainingMinutes: mm, timeRemainingSeconds: ss, awayTeamScore: a, homeTeamScore: h, ...x });
// a box row: [id, team, first, last, seconds played, on the floor?, fouls]
const STAMP0 = Date.parse('2026-12-20T19:40:00.000Z');
const row = (id, tid, first, last, secs, on, pf = 1, N = STAMP0) => ({ id: 9000 + id, sport: 'ncaaw', playerId: id, teamId: tid, gameStatus: 'inprogress', dateTime: DT, minutes: Math.floor(secs / 60), seconds: secs % 60,
  onCourtAt: new Date(on ? N : N - 400000).toISOString(), started: null, statValues: [{ label: 'min', value: Math.floor(secs / 60) }, { label: 'pts', value: 6 }, { label: 'reb', value: 3 }, { label: 'ast', value: 1 }, { label: 'pf', value: pf }],
  player: { id, firstName: first, lastName: last }, team: { key: tid === H ? 'HOM' : 'AWY' } });
// HOM: five starters (the most minutes) on the bench, five of the bench on; AWY: three starters and two of its bench on. m: each side's
// minutes in the order below (the starters first) — each side adds up to five at a time
const HOM_P = [[21, 'Kay', 'Starr'], [22, 'Lia', 'Moss'], [23, 'Ana', 'Reyes'], [24, 'Bo', 'Lund'], [25, 'Cy', 'Hart'], [26, 'Di', 'Vale'], [27, 'Em', 'Cole'], [28, 'Fay', 'Ross'], [29, 'Gia', 'Penn'], [30, 'Hal', 'Ives']];
const AWY_P = [[41, 'Ida', 'Knox'], [42, 'Jo', 'Webb'], [43, 'Kit', 'Lam'], [44, 'Liv', 'Ng'], [45, 'Mo', 'Ott'], [46, 'Nia', 'Pratt'], [47, 'Oda', 'Quin'], [48, 'Pia', 'Rudd'], [49, 'Rae', 'Sims'], [50, 'Sol', 'Tate']];
const box = (homMin, awyMin, homOn, awyOn, N = STAMP0) => [...HOM_P.map((p, i) => row(p[0], H, p[1], p[2], homMin[i], homOn.includes(i), 1, N)), ...AWY_P.map((p, i) => row(p[0], A, p[1], p[2], awyMin[i], awyOn.includes(i), 1, N))];
const mins = a => a.map(m => Math.round(m * 60));
// the break before the 4th (30:00 played: 150 minutes a side) and 4:00 into the 4th (34:00: 170 a side)
const BOX_Q4 = box(mins([27, 26, 25, 24, 23, 7, 6, 6, 6, 0]), mins([25, 25, 25, 25, 25, 7, 6, 6, 6, 0]), [], []);
const BOX_NOW = box(mins([29, 28, 27, 26, 25, 10, 9, 8, 8, 0]), mins([27, 27, 27, 26, 26, 9, 8, 0, 10, 10]), [5, 6, 7, 8, 9], [0, 1, 2, 8, 9], STAMP0 + 600000);
const rec0 = (x = {}) => ({ at: Date.now() - 2 * 3600e3, ver: 'test', kind: 'pre', sport: 'ncaaw', label: 'AWY @ HOM', names: NM, frac: 1, fracRaw: 1, bar: 60, live: null,
  bk: { 21: [0.5, 36], 22: [0.5, 34] },
  pred: { summary: 's', winner: { team: 'HOM', win_probability: 97, projected_score: 'AWY 40 - HOM 90' }, projected_points: { away: 40, home: 90 }, team_picks: [], player_props: [], player_projections: [], poll_picks: [], period_points: [], team_stats: [], market_reads: [], key_factors: ['k'], risks: ['r'] }, ...x });
const TP = (m, p, c, x = {}) => ({ market: m, pick: p, confidence: c, team: 'game', counts: 'score', reason: 'r', against: 'a', ...x });
const PP = (player, market, pick, line, c = 80, x = {}) => ({ player, market, pick, line, confidence: c, projection: pick === 'under' ? line - 3 : line + 3, range_low: 0, range_high: line + 8, reason: 'r', ...x });

// ── shared: the game on screen in the 4th, HOM up 51 ──
const live = (names = [], store = {}) => load(['cur', 'view', 'settings', 'floorOf', 'frSee', 'mount', ...names], { settings: { totalsHigh: true, minConf: 60, open: true, learn: true }, ...store }, { doc: stubDoc(), setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 5)) });
const onScreen = (S, g, bx, data, preds) => { Object.assign(S.cur, { game: g, sport: 'ncaaw', key: `ncaaw:${GID}`, gameId: GID, data, preds: preds || { pre: data, live: null, half: null, live2: null }, phase: 'done', liveBox: bx, liveTeamBox: [], livePeriods: [], liveInjuries: [], boxAt: Date.now() }); };
// Real's minute-by-minute score (a frame a minute: x the share of 40 minutes played)
const frames = list => ({ stats: { differential: { scrubFrames: list.map(([m, a, h]) => ({ x: (m / 40).toFixed(3), awayScore: a, homeScore: h })) } } });

// 1) the bench note's "of the 4th's N min" is five-at-a-time player-minutes: never more than the 4th's own minutes played
{
  const S = live(['benchNoteHtml']);
  const g = game(4, 6, 0, 31, 82); // (4:00 into a 10-minute 4th)
  onScreen(S, g, BOX_Q4, rec0()); S.floorOf(BOX_Q4);
  onScreen(S, g, BOX_NOW, rec0()); S.floorOf(BOX_NOW);
  const b = txt(S.benchNoteHtml(PP('Kay Starr', 'Points', 'under', 14.5), rec0()));
  const m = /of the 4th's (\d+) min/.exec(b);
  T("R1 the bench note never says the 4th has more minutes than were played in it (4:00 of a 10-minute quarter)", () => [!m || +m[1] <= 4, b]);
}
// 2) garbage time that ended and began again while the Total tile was not drawn: the frames' later start, not the first sighting
{
  const S = live(['gtTotHtml']);
  const r = rec0();
  const g0 = game(3, 2, 0, 30, 55); // (Q3 2:00, up 25: garbage time — first sighting, T = 28)
  onScreen(S, g0, null, r);
  const a0 = txt(S.gtTotHtml(g0, 'ncaaw'));
  // the tile not drawn meanwhile (another tab): up 18 at 32:00 (not garbage), 22 from 33:00
  S.frSee(GID, frames([[0, 0, 0], [20, 20, 40], [28, 30, 55], [30, 33, 58], [31, 36, 58], [32, 40, 58], [33, 40, 62], [34, 41, 63]]));
  const g1 = game(4, 6, 0, 41, 63);
  onScreen(S, g1, null, r);
  const a1 = txt(S.gtTotHtml(g1, 'ncaaw'));
  T('R2 garbage time began again at Q4 7:00 by Real\'s frames: the tile says so, not the first sighting at Q3 2:00', () => [/since Q3 2:00/.test(a0) && /since Q4 7:00/.test(a1), [a0, a1]]);
}
done();
