// 1.70.12, the merge's fix round 2 — the safety review's findings on (l)'s near-immediate live stats, each a check that fails on the build
// before the fix (RP_FILE=<that copy>):
//   R-F1 folded, no box read but the live check's own; a 429 on the game's /stats steps the poll down whether or not the panel is open;
//   R-F2 a socket frame is taken only when it proves its game (a row of the box held, or team boxes naming both sides);
//   R-F3 the panel's own read through Real's reader is never counted as "heard from Real's page";
//   R-F4 the 3-s mark stamped when a /stats of the game on screen is actually sent, whoever asked (a reading's gathering too);
//   R-F5 a tab without the game's lease keeps 1.70.10's one score read in 6 s;
//   R-F6 the score read's wait for the socket asks whether the box held is of the score now;
//   the redraw signature reads the last frame of the box's differential and momentum, not only their counts.
// (R-F7 is in v17012l_unit §1, R-F8 in v17012_payload_unit, R's cautions on L-2 / L-3 in tests/v17012m.js.)
// The worlds are tests/_vt_world.js: the whole script on a virtual clock against a stand-in Real (made-up answers in Real's shapes).
// Run: node tests/v17012r_unit.js   (ends "N checks, 0 wrong")
const path = require('path'), { execFileSync } = require('child_process');
const { load } = require('./_script');
const FILE = process.env.RP_FILE;
let checks = 0, wrong = 0;
const check = (what, ok, got) => { checks++; if (!ok) wrong++; console.log(`${ok ? 'ok   ' : 'WRONG'} ${what}${got !== undefined ? ` → ${typeof got === 'string' ? got : JSON.stringify(got)}` : ''}`); };
const world = sc => { const out = execFileSync(process.execPath, [path.join(__dirname, '_vt_world.js'), JSON.stringify(sc)], { env: process.env, maxBuffer: 64e6, timeout: 600000 }).toString().trim().split('\n').pop(); return JSON.parse(out); };
const statsOf = w => (w.reads || []).filter(r => /\/stats$/.test(r.p));
const gaps = xs => { const g = []; for (let i = 1; i < xs.length; i++) g.push(xs[i].at - xs[i - 1].at); return g; };
const min = a => (a.length ? Math.min(...a) : Infinity);
const S6 = s => +(s / 1000).toFixed(2);
(async () => {
  // ================================================================================================================================
  // R-F1 — folded: the store scoring every 3 s brings only the live check's box reads; opening the panel brings the poll back
  // ================================================================================================================================
  {
    const w = world({ seconds: 240, open: false, scoreEvery: 3000, pts: 1, openAt: 150 }), st = statsOf(w);
    const before = st.filter(r => r.at < 150000), after = st.filter(r => r.at >= 151000 && r.at < 240000);
    const rd = (w.liveSt && w.liveSt.rd) || {};
    check('R-F1a folded with a score every 3 s for 2.5 min: only the live check\'s box reads (one in 36 s — 1.70.10\'s), none for a score', before.length <= 5 && min(gaps(before)) >= 30000, { reads: before.map(r => S6(r.at)) });
    check('R-F1b …and opened: the box read for the scores again, as near the score as the 3-s mark lets it', after.length >= 20 && (rd.score || 0) > 0, { reads: after.length, rd });
    const g = world({ seconds: 360, open: false, storm: [30, 330], only429: 'stats$', scoreEvery: 7000 });
    check('R-F1c folded through a 429 storm on the game\'s /stats: Real\'s rate limit seen and the poll stepped down (before: never, the panel folded)', !!g.liveSt && g.liveSt.e429 > 0 && g.liveSt.steps > 0 && g.lp && g.lp.backUntil > 0, { liveSt: g.liveSt, lp: g.lp });
  }
  // ================================================================================================================================
  // R-F4 — the 3-s mark from the last /stats of the game actually sent: a reading's gathering, then a score
  // ================================================================================================================================
  {
    const w = world({ seconds: 60, scoreEvery: 0, events: [[20000, 'gather'], [21000, 'score', [41, 38]], [40000, 'gather'], [40500, 'score', [41, 40]]] }), st = statsOf(w);
    const bad = [];
    for (const g of w.gathers) { const i = st.findIndex(r => r.at >= g); if (i < 0) { bad.push({ g, sent: null }); continue; } const nx = st[i + 1]; if (nx && nx.at - st[i].at < 3000) bad.push({ gather: S6(st[i].at), next: S6(nx.at) }); }
    check('R-F4a a gathering\'s /stats of the game on screen, then a score: no box read of the live paths inside 3 s of the one sent', w.gathers.length === 2 && !bad.length, { bad, reads: st.map(r => S6(r.at)) });
    const f = world({ seconds: 360, open: false, storm: [60, 300] }), fs = statsOf(f);
    check('R-F4b R\'s folded storm: no retry-then-fresh pair (303.00 / 303.12 s before) — no two /stats sends within 1 s', min(gaps(fs)) >= 1000, { reads: fs.map(r => S6(r.at)) });
    const o = world({ seconds: 360, storm: [60, 300] }), os = statsOf(o);
    check('R-F4c (guard) open through the same storm: a read\'s own retries are the pool\'s (1.5 s and more), never closer', min(gaps(os)) >= 1500 && os.length >= 10, { min: min(gaps(os)), n: os.length });
  }
  // ================================================================================================================================
  // R-F5 — a tab without the game's lease: 1.70.10's one score read in 6 s
  // ================================================================================================================================
  {
    const w = world({ seconds: 120, scoreEvery: 3000, pts: 1, leaseOther: 1 }), st = statsOf(w);
    check('R-F5a another tab holds the game\'s lease, a score every 3 s: this tab\'s box reads at most one in 6 s (before: one in 3 s)', min(gaps(st)) >= 5800 && st.length <= 21, { n: st.length, min: min(gaps(st)) });
    const m = world({ seconds: 120, scoreEvery: 3000, pts: 1 }), ms = statsOf(m);
    check('R-F5b (guard) the tab holding the lease keeps the 3-s mark for a score', min(gaps(ms)) >= 2900 && ms.length >= 35, { n: ms.length, min: min(gaps(ms)) });
  }
  // ================================================================================================================================
  // R-F6 — the score read's wait for Real's socket: no read only when the box held is of the score now
  // ================================================================================================================================
  {
    const w = world({ seconds: 90, scoreEvery: 0, events: [[10000, 'ws', [40, 38]], [30000, 'ws', [40, 38]], [31000, 'score', [42, 38]], [50000, 'score', [44, 38]], [51000, 'ws', [44, 38]], [76000, 'ws', [46, 38]], [76500, 'score', [46, 38]]] }), st = statsOf(w);
    const inW = (a, b) => st.filter(r => r.at > a && r.at <= b).map(r => S6(r.at));
    check('R-F6a the socket\'s frame first (of the score before), then a score: the frame never cancels the score\'s read — one within 3.5 s', inW(31000, 34500).length === 1, { reads: st.map(r => S6(r.at)) });
    check('R-F6b the score first, then the socket\'s frame of it a second later: no read of the panel\'s (Real\'s box came)', inW(50000, 53500).length === 0, inW(50000, 53500));
    check('R-F6c the socket\'s frame of the score just before Real\'s store pushes it: no read', inW(76000, 79500).length === 0, inW(76000, 79500));
  }
  // ================================================================================================================================
  // R-F2 — a frame is taken only when it proves its game; R-F3 — the panel's own read through Real's reader
  // ================================================================================================================================
  const ID = 77, A = 11, H = 12;
  const row = (id, tid, pts) => ({ id, teamId: tid, playerId: id * 10, minutes: 10, seconds: 0, player: { firstName: 'P', lastName: `N${id}` }, statValues: [{ label: 'pts', value: String(pts) }] });
  const BOX = p => ({ playerBoxScores: [row(1, A, p), row(2, H, 6)], gameBoxScore: { periods: [{ sequence: 1, label: '1st', awayTeamScore: 20, homeTeamScore: 18 }], teamBoxScores: [{ teamId: A, statValues: [] }, { teamId: H, statValues: [] }] }, stats: { injuries: [{ player: { firstName: 'P', lastName: 'N1' }, status: 'Questionable' }], largestLead: { away: 3, home: 2 } } });
  const G = { id: ID, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamScore: 40, homeTeamScore: 38, awayTeamId: A, homeTeamId: H, period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 10, dateTime: new Date(Date.now() - 3600e3).toISOString() };
  class Resp { constructor(url, body) { this.url = url; this.status = 200; this._b = body; } json() { return Promise.resolve(this._b); } text() { return Promise.resolve(JSON.stringify(this._b)); } }
  const S = load(['cur', 'view', 'readLiveBox0', 'wsHeard', 'realGetApp', 'boxSigOf', '~liveSt', '~lp', '~boxLast'], { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false, open: true } }, { file: FILE, win: { XMLHttpRequest: class {}, Response: Resp }, setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 3)) });
  Object.assign(S.cur, { key: `nba:${ID}`, gameId: ID, sport: 'nba', watch: { id: ID, sport: 'nba' }, game: G, gameAt: Date.now(), preds: { pre: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: 0, phase: 'done' });
  await S.readLiveBox0(S.cur.watch, () => true, 'page', { st: BOX(4), at: Date.now() - 1000 });
  const held = () => JSON.stringify([S.cur.liveBox, S.cur.liveInjuries, S.boxLast && S.boxLast.st && S.boxLast.st.stats]);
  const h0 = held(), ws0 = () => ({ ...(S.liveSt && S.liveSt.ws) });
  const frames = [
    ['a stats-only frame (another game\'s socket: its injuries, a run, a lead)', { stats: { injuries: [{ player: { firstName: 'Other', lastName: 'Guy' }, status: 'Out' }], activeRun: { teamId: 55, points: 12 }, largestLead: { away: 25, home: 0 } } }],
    ['a frame with another game\'s rows (ids not in the box held, of neither side)', { playerBoxScores: [row(901, 55, 9), row(902, 56, 3)] }],
    ['a frame with both games\' rows mixed', { playerBoxScores: [row(1, A, 11), row(901, 55, 9)] }],
    ['an empty frame', { playerBoxScores: [], playerBoxScorePriority: [901, 902] }],
  ];
  for (const [what, f] of frames) {
    const b = ws0(); S.wsHeard(f, Date.now());
    const a = ws0();
    check(`R-F2 ${what}: set aside, counted — the box, the injuries, the stats and the socket's mark untouched`, held() === h0 && a.off === (b.off || 0) + 1 && (a.took || 0) === (b.took || 0) && S.lp.wsKey === '', { ws: a, wsKey: S.lp.wsKey });
  }
  S.wsHeard({ playerBoxScores: [row(1, A, 12)] }, Date.now());
  check('R-F2 (guard) a frame with a row of the box held: taken, through the one writer', (S.cur.liveBox || []).some(r => r.id === 1 && r.statValues[0].value === '12') && S.lp.wsKey === `nba:${ID}`, S.liveSt && S.liveSt.ws);
  S.wsHeard({ gameBoxScore: { periods: [{ sequence: 1, label: '1st', awayTeamScore: 22, homeTeamScore: 18 }], teamBoxScores: [{ teamId: A, statValues: [] }, { teamId: H, statValues: [] }] } }, Date.now());
  check('R-F2 (guard) a frame whose team boxes name both sides: taken', S.liveSt && S.liveSt.ws && S.liveSt.ws.took === 2, S.liveSt && S.liveSt.ws);
  // R-F3
  const box0 = JSON.stringify(S.cur.liveBox), pg0 = (S.liveSt && S.liveSt.page) || 0;
  const url = `https://web.realapp.com/games/${ID}/sport/nba/stats`;
  const got = await S.realGetApp(`/games/${ID}/sport/nba/stats`, async u => new Resp(u, BOX(30)).json());
  await new Promise(r => setTimeout(r, 30));
  check('R-F3 the panel\'s own /stats through Real\'s reader: its answer handed back, never taken as Real\'s page\'s box (no "heard", the box held untouched)', !!got && got.playerBoxScores && ((S.liveSt && S.liveSt.page) || 0) === pg0 && JSON.stringify(S.cur.liveBox) === box0, { page: S.liveSt && S.liveSt.page });
  await new Resp(url, BOX(31)).json(); await new Promise(r => setTimeout(r, 30));
  check('R-F3 (guard) Real\'s page\'s own /stats answer (not the panel\'s): heard, its box taken', ((S.liveSt && S.liveSt.page) || 0) === pg0 + 1 && (S.cur.liveBox || []).some(r => r.id === 1 && r.statValues[0].value === '31'), { page: S.liveSt && S.liveSt.page });
  // ================================================================================================================================
  // The redraw signature: the last frame of the box's lists
  // ================================================================================================================================
  {
    const fr = v => ({ ...BOX(4), stats: { differential: { scrubFrames: [{ x: 1, awayScore: 2, homeScore: 0 }, { x: 2, awayScore: v, homeScore: 0 }] }, momentum: { scrubFrames: [{ x: 1, value: 0.1 }, { x: 2, value: 0.2 }] } } });
    const mo = v => ({ ...BOX(4), stats: { differential: { scrubFrames: [{ x: 1, awayScore: 2, homeScore: 0 }] }, momentum: { scrubFrames: [{ x: 1, value: 0.1 }, { x: 2, value: v }] } } });
    check('the redraw signature moves when the last frame of the differential moves at the same count', S.boxSigOf(fr(4)) !== S.boxSigOf(fr(5)));
    check('…and the momentum\'s', S.boxSigOf(mo(0.2)) !== S.boxSigOf(mo(0.4)));
    check('(guard) the same box, the same signature', S.boxSigOf(fr(4)) === S.boxSigOf(fr(4)));
  }
  console.log(`${checks} checks, ${wrong} wrong`);
  process.exit(wrong ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
