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
// Fix round 7 adds the poll that follows Real's own signs (R7a–c); fix round 8 its cap, the notice as a sign and the lease through a rest (R7d–f), renewed only at a real read (R8-N1).
// Fix round 5 adds M-N4 (a read weighed part by part), the NHL ejection baseline, S-1 (a reading's box and bglSeed are whole boxes).
// Fix round 4 adds the re-checks: M-N1 (a socket frame stamps only what it carries), M-N2, R-N1, R-N2; R-N5 makes the guards compare differences.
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
    const w = world({ seconds: 90, scoreEvery: 0, events: [[10000, 'ws', [40, 38]], [29000, 'ws', [40, 38]], [31000, 'score', [42, 38]], [45000, 'ws', [42, 38]], [50000, 'score', [44, 38]], [51000, 'ws', [44, 38]], [66000, 'ws', [44, 38]], [76000, 'ws', [46, 38]], /* (1.96.0: the socket at a steady pace, under 20 s apart: only then does it stand for a read — it is started for every live game now) */ [76500, 'score', [46, 38]]] }), st = statsOf(w);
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
  const tk0 = (S.liveSt && S.liveSt.ws.took) || 0; // (fix round 4 — R-N5: the guards compare differences, so they pass before the fix too)
  S.wsHeard({ playerBoxScores: [row(1, A, 12)] }, Date.now());
  check('R-F2 (guard) a frame with a row of the box held: taken, through the one writer', (S.cur.liveBox || []).some(r => r.id === 1 && r.statValues[0].value === '12') && S.liveSt.ws.took === tk0 + 1 && S.lp.wsKey === `nba:${ID}`, S.liveSt && S.liveSt.ws);
  const tk1 = S.liveSt.ws.took;
  S.wsHeard({ gameBoxScore: { periods: [{ sequence: 1, label: '1st', awayTeamScore: 22, homeTeamScore: 18 }], teamBoxScores: [{ teamId: A, statValues: [] }, { teamId: H, statValues: [] }] } }, Date.now());
  check('R-F2 (guard) a frame whose team boxes name both sides: taken', S.liveSt && S.liveSt.ws && S.liveSt.ws.took === tk1 + 1, S.liveSt && S.liveSt.ws);
  // R-F3
  const box0 = JSON.stringify(S.cur.liveBox), pg0 = (S.liveSt && S.liveSt.page) || 0;
  const url = `https://web.realapp.com/games/${ID}/sport/nba/stats`;
  const got = await S.realGetApp(`/games/${ID}/sport/nba/stats`, async u => new Resp(u, BOX(30)).json());
  await new Promise(r => setTimeout(r, 30));
  check('R-F3 the panel\'s own /stats through Real\'s reader: its answer handed back, never taken as Real\'s page\'s box (no "heard", the box held untouched)', !!got && got.playerBoxScores && ((S.liveSt && S.liveSt.page) || 0) === pg0 && JSON.stringify(S.cur.liveBox) === box0, { page: S.liveSt && S.liveSt.page });
  const pg1 = (S.liveSt && S.liveSt.page) || 0;
  await new Resp(url, BOX(31)).json(); await new Promise(r => setTimeout(r, 30));
  check('R-F3 (guard) Real\'s page\'s own /stats answer (not the panel\'s): heard, its box taken', ((S.liveSt && S.liveSt.page) || 0) === pg1 + 1 && (S.cur.liveBox || []).some(r => r.id === 1 && r.statValues[0].value === '31'), { page: S.liveSt && S.liveSt.page });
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
  // ================================================================================================================================
  // Fix round 4 — the re-checks: M-N1 (each part of the box at the moment it was really read), M-N2, R-N1, R-N2
  // ================================================================================================================================
  {
    // M-N1, the reviewer's probe (recheck/wsrows.js) as a check: a box read at 4:00 of the 2nd quarter, the game now at 9:00 of the 3rd, then a
    // socket frame of one player's row alone
    const S4 = load(['readLiveBox0', 'boxFromWs', 'cur', 'rowsBehind', 'scoreAt', 'trackPick', 'boxThen'], { settings: { minConf: 75 } }, { file: FILE, win: { XMLHttpRequest: class {} }, setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 3)) });
    const Gm = o => ({ id: 7, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, ...o });
    const rw = (id, t, pts) => ({ id, playerId: id, teamId: t, player: { firstName: 'P', lastName: 'N' + id }, statValues: [{ label: 'min', value: '10' }, { label: 'pts', value: String(pts) }] });
    const tb = (a, h) => [{ teamId: 1, statValues: [{ label: 'pts', value: String(a) }, { label: 'fga', value: '40' }] }, { teamId: 2, statValues: [{ label: 'pts', value: String(h) }, { label: 'fga', value: '38' }] }];
    const per = (q2a, q2h) => [{ sequence: 1, label: '1st', awayTeamScore: 25, homeTeamScore: 25 }, { sequence: 2, label: '2nd', awayTeamScore: q2a, homeTeamScore: q2h }, { sequence: 3, label: '3rd', awayTeamScore: null, homeTeamScore: null }, { sequence: 4, label: '4th', awayTeamScore: null, homeTeamScore: null }];
    const g1 = Gm({ period: 2, periodName: '2nd', timeRemainingMinutes: 4, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48 });
    Object.assign(S4.cur, { sport: 'nba', key: 'nba:7', game: g1, watch: { id: 7, sport: 'nba' }, preds: {} });
    const st1 = { playerBoxScores: [rw(1, 1, 20), rw(2, 2, 18)], gameBoxScore: { periods: per(25, 23), teamBoxScores: tb(50, 48) }, stats: {} };
    await S4.readLiveBox0(S4.cur.watch, () => true, 'page', { st: st1, at: Date.now() - 150000 });
    const g2 = Gm({ period: 3, periodName: '3rd', timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 66, homeTeamScore: 60 }); S4.cur.game = g2;
    const rec = { sport: 'nba', label: 'A @ H', names: { a: ['AWY'], h: ['HOM'] }, kind: 'pre', frac: 1, fracRaw: 1, pred: { projected_points: { away: 112, home: 108 } } };
    const P = () => { const r = S4.trackPick({ market: '2nd Half Total', pick: 'Over 112.5', team: 'game', counts: 'score', confidence: 50, reason: '' }, false, rec, S4.cur.game, S4.cur.liveBox); return r ? [+r.p.toFixed(4), r.nums && r.nums.have] : null; };
    const before = { rb: S4.rowsBehind('nba', S4.cur.game, 2), p: P() };
    S4.boxFromWs({ playerBoxScores: [rw(1, 1, 26)] }, Date.now()); await new Promise(r => setTimeout(r, 20));
    const after = { rb: S4.rowsBehind('nba', S4.cur.game, 2), p: P(), at: S4.scoreAt(0.5, 'nba', rec, S4.cur.game) };
    check('M-N1a (the reviewer\'s probe) a frame of one player\'s row after the period boundary: the held period rows stay of their own moment — rowsBehind true, "2nd Half Total Over 112.5" not priced from them (before: 83.5 % with 28 so far where the truth is 11)', before.rb === true && after.rb === true && after.p === null && after.at == null, { before, after });
    let tbThen = null, plThen = null; try { tbThen = S4.boxThen(S4.cur.game, S4.cur.liveBox, 'tb'); plThen = S4.boxThen(S4.cur.game, S4.cur.liveBox, 'pl'); } catch (e) { tbThen = `threw ${e.message}`; }
    check('M-N1b …and the held team box keeps its own moment: a team count is priced as at the box\'s 2nd-quarter read (boxThen\'s team box), the players\' rows the frame carried as now', !!tbThen && tbThen.g && tbThen.g.period === 2 && plThen === null, { tb: tbThen && tbThen.g ? [tbThen.g.period, tbThen.mins] : tbThen, pl: plThen });
    S4.boxFromWs({ playerBoxScores: [rw(1, 1, 30)], gameBoxScore: { periods: per(35, 30), teamBoxScores: tb(66, 60) } }, Date.now() + 5); await new Promise(r => setTimeout(r, 20));
    check('M-N1c (guard) a frame that carries its game box does stamp the period rows as now: rowsBehind false', S4.rowsBehind('nba', S4.cur.game, 2) === false, S4.cur.boxMom && S4.cur.boxMom.rows && S4.cur.boxMom.rows.where);
    // the poll / live check still bring the whole box on their own turn while the socket sends player rows alone
    const ev = [[10000, 'ws', [40, 38]]]; for (let t = 12000; t < 120000; t += 2000) ev.push([t, 'wsr']);
    const w = world({ seconds: 120, scoreEvery: 0, events: ev }), st = statsOf(w).filter(r => r.at > 12000);
    check('M-N1d a socket sending one player\'s row every 2 s: the poll still reads the whole box on its own 12-s turn (before: starved — only the live check\'s read every 36 s)', st.length >= 8 && min(gaps(st)) >= 11000 && (w.liveSt.rd.poll || 0) >= 8, { reads: st.map(r => S6(r.at)), rd: w.liveSt && w.liveSt.rd });
  }
  {
    // M-N2: the end-of-regulation box drawn whatever the redraw signature says
    const SRC = require('fs').readFileSync(FILE || path.join(__dirname, '..', 'real-predictor.user.js'), 'utf8');
    check('M-N2 the end-of-regulation read draws whatever the signature: endBoxFire hands boxDraw(true), and boxDraw\'s signature test gives way to it (bdForce, cleared at the draw)', /'end'\)\.then\(r => \{ if \(r\) boxDraw\(true\); \}\)/.test(SRC) && /if \(bdSig === boxSigNow && !bdOld && !bdForce\) return;/.test(SRC) && /bdSig = boxSigNow; bdForce = false;/.test(SRC));
  }
  {
    // R-N1: "stepped down" counts a change of level only
    const g = world({ seconds: 360, open: false, storm: [30, 330], only429: 'stats$', scoreEvery: 7000 });
    check('R-N1 a 5-minute 429 storm on /stats: Real\'s refusals seen 15 times, the poll stepped down twice — 12 s, then the live check alone — (before: 8 "steps", each re-armed hold counted)', !!g.liveSt && g.liveSt.e429 > 2 && g.liveSt.steps === 2, g.liveSt);
    // R-N2: a live /stats read looks at its gates again once its turn comes
    const a = world({ seconds: 60, scoreEvery: 0, events: [[20000, 'gather'], [20500, 'score', [41, 38]], [22000, 'gather']] }), sa = statsOf(a);
    const gi = new Set(a.gathers.map(gt => sa.findIndex(r => r.at >= gt)).filter(i => i >= 0)), bad = []; // (the gatherings' own sends — not a live path's)
    for (const i of gi) { const nx = sa.slice(i + 1).find((r, j) => !gi.has(i + 1 + j)); if (nx && nx.at - sa[i].at < 3000) bad.push([S6(sa[i].at), S6(nx.at)]); }
    check('R-N2a a reading\'s gathering sends the game\'s /stats while a live read waits for its 3-s mark: that read gives its turn up (before: 22.08 then 23.10)', !bad.length, { bad, reads: sa.map(r => S6(r.at)) });
    const f = world({ seconds: 40, scoreEvery: 0, events: [[20000, 'gather'], [22000, 'fold']] }), sf = statsOf(f).filter(r => r.at > 22000 && r.at < 30000);
    check('R-N2b the panel folded while the poll\'s read waited for the mark: nothing read (before: read at 23.10, folded)', sf.length === 0, sf.map(r => S6(r.at)));
  }
  // ================================================================================================================================
  // Fix round 5 — M-N4 (a read that lands weighed part by part), M's note on the NHL ejection baseline, S-1 (the whole box's time)
  // ================================================================================================================================
  {
    const Gm = o => ({ id: 7, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, ...o });
    const rw = (id, t, pts) => ({ id, playerId: id, teamId: t, player: { firstName: 'P', lastName: 'N' + id }, statValues: [{ label: 'min', value: '10' }, { label: 'pts', value: String(pts) }] });
    const per = (q2a, q2h, q3a, q3h) => [{ sequence: 1, label: '1st', awayTeamScore: 25, homeTeamScore: 25 }, { sequence: 2, label: '2nd', awayTeamScore: q2a, homeTeamScore: q2h }, { sequence: 3, label: '3rd', awayTeamScore: q3a, homeTeamScore: q3h }, { sequence: 4, label: '4th', awayTeamScore: null, homeTeamScore: null }];
    const tb = (a, h) => [{ teamId: 1, statValues: [{ label: 'pts', value: String(a) }] }, { teamId: 2, statValues: [{ label: 'pts', value: String(h) }] }];
    const setup = async (lateHeard) => {
      const fresh = { playerBoxScores: [rw(1, 1, 30), rw(2, 2, 25)], gameBoxScore: { periods: per(35, 30, 6, 5), teamBoxScores: tb(66, 60) }, stats: {} };
      const fetch = async url => { await new Promise(r => setTimeout(r, 400)); const pth = new URL(url).pathname; return { status: 200, ok: true, headers: { get: () => null }, json: async () => (/\/stats$/.test(pth) ? fresh : {}) }; };
      const S5 = load(['readLiveBox0', 'boxFromWs', 'boxFromPage', 'cur', 'rowsBehind', 'scoreAt', 'wrappedFetch'], { settings: { minConf: 75, apiKey: '' } }, { file: FILE, fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
      await S5.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      Object.assign(S5.cur, { sport: 'nba', key: 'nba:7', game: Gm({ period: 2, periodName: '2nd', timeRemainingMinutes: 4, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48 }), watch: { id: 7, sport: 'nba' }, preds: {} });
      await S5.readLiveBox0(S5.cur.watch, () => true, 'page', { st: { playerBoxScores: [rw(1, 1, 20), rw(2, 2, 18)], gameBoxScore: { periods: per(25, 23, null, null), teamBoxScores: tb(50, 48) }, stats: {} }, at: Date.now() - 120000 });
      S5.cur.game = Gm({ period: 3, periodName: '3rd', timeRemainingMinutes: 9, timeRemainingSeconds: 0, awayTeamScore: 66, homeTeamScore: 60 });
      const pr = S5.readLiveBox0(S5.cur.watch, () => true, 'poll');
      await new Promise(r => setTimeout(r, 150)); lateHeard(S5);
      const r = await pr; return { S5, r };
    };
    { const { S5, r } = await setup(S5 => S5.boxFromWs({ playerBoxScores: [rw(1, 1, 28)] }, Date.now()));
      const pts = id => { const x = (S5.cur.liveBox || []).find(b => b.id === id); return x && x.statValues[1].value; };
      check('M-N4a (the reviewer\'s starve.js) a frame of one player\'s row lands while the poll\'s whole box is in flight: the poll is taken — its period rows (rowsBehind false, the 2nd half 60-55 known) and team boxes — (before: dropped whole, {drop: true})', !!r && !r.drop && S5.rowsBehind('nba', S5.cur.game, 2) === false && JSON.stringify(S5.scoreAt(0.5, 'nba', { sport: 'nba', pred: {} }, S5.cur.game)) === '[60,55]' && JSON.stringify(S5.cur.liveTeamBox) === JSON.stringify(tb(66, 60)), { r, rb: S5.rowsBehind('nba', S5.cur.game, 2) });
      check('M-N4b …and the players\' rows shown are never older than the frame\'s: the player the frame carried (heard after the poll was asked) keeps its row, 28; the other comes from the poll, 25', pts(1) === '28' && pts(2) === '25', [pts(1), pts(2)]); }
    { const { S5, r } = await setup(S5 => S5.boxFromPage(7, 'nba', { playerBoxScores: [rw(1, 1, 29), rw(2, 2, 24)], gameBoxScore: { periods: per(35, 30, 4, 3), teamBoxScores: tb(64, 58) }, stats: {} }, Date.now()));
      check('M-N4c (guard) a whole box heard from Real\'s page while the poll is in flight: the older read never replaces it — dropped, the heard period rows and team box kept', !!r && r.drop === true && (S5.cur.livePeriods || [])[2] && S5.cur.livePeriods[2].awayTeamScore === 4 && JSON.stringify(S5.cur.liveTeamBox) === JSON.stringify(tb(64, 58)), r); }
  }
  {
    // M's note: a socket frame's rows count as a box read for the NHL ejection baseline — only the rows it carried
    const S6n = load(['readLiveBox0', 'boxFromWs', 'cur', 'ejHear', 'ejOf', 'ejMem'], { settings: { minConf: 60 } }, { file: FILE, win: { XMLHttpRequest: class {} }, setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 3)) });
    const GID = 2026020558, sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
    const G = { id: GID, sport: 'nhl', season: 2026, seasonType: 'regularseason', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 15, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, awayTeamId: 12, homeTeamId: 59, dateTime: new Date(Date.now() - 5400e3).toISOString() };
    const JA = toi => ({ id: 1, playerId: 8482093, teamId: 12, position: 'RW', player: { id: 8482093, firstName: 'Seth', lastName: 'Jarvis', teamId: 12 }, statValues: sv({ pts: 0, sog: 0, toi }) });
    const AHO = toi => ({ id: 2, playerId: 8478427, teamId: 12, position: 'C', player: { id: 8478427, firstName: 'Sebastian', lastName: 'Aho', teamId: 12 }, statValues: sv({ pts: 0, sog: 2, toi }) });
    const CO = () => ({ id: 3, playerId: 8483431, teamId: 59, position: 'C', player: { id: 8483431, firstName: 'Logan', lastName: 'Cooley', teamId: 59 }, statValues: sv({ pts: 1, sog: 3, toi: '14:02' }) });
    Object.assign(S6n.cur, { sport: 'nhl', key: `nhl:${GID}`, gameId: GID, watch: { sport: 'nhl', id: GID }, game: G, preds: {}, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [] });
    await S6n.readLiveBox0(S6n.cur.watch, () => true, 'page', { st: { playerBoxScores: [JA('07:22'), AHO('15:10'), CO()], gameBoxScore: { periods: [], teamBoxScores: [{ teamId: 12, statValues: [] }, { teamId: 59, statValues: [] }] }, stats: {} }, at: Date.now() - 60000 });
    const EJ = { id: 2036497000, gameId: GID, sport: 'nhl', points: 0, primaryPlayerId: 8482093, teamId: 12, type: 'Penalty', detail: 'Boarding + Game-misconduct', label: 'Boarding + Game-misconduct', metricLabel: 'Boarding + Game-misconduct', period: 2, timeRemainingMinutes: 16, timeRemainingSeconds: 11, additionalInfo: { penaltyMinutes: 15 }, primaryPlayer: { id: 8482093, teamId: 12, firstName: 'Seth', lastName: 'Jarvis' }, display: { clock: { period: 'P2', time: '16:11' } } };
    S6n.ejHear(GID, { plays: [EJ] });
    await new Promise(r => setTimeout(r, 5));
    S6n.boxFromWs({ playerBoxScores: [AHO('15:40')] }, Date.now()); await new Promise(r => setTimeout(r, 10));
    const jaRow = () => (S6n.cur.liveBox || []).find(b => b.playerId === 8482093);
    const w0 = S6n.ejOf(jaRow(), S6n.cur.game), t0a = [...(S6n.ejMem.get(String(GID)) || new Map()).values()][0]?.t0;
    S6n.boxFromWs({ playerBoxScores: [JA('07:22')] }, Date.now() + 5); await new Promise(r => setTimeout(r, 10));
    S6n.ejOf(jaRow(), S6n.cur.game); const t0b = [...(S6n.ejMem.get(String(GID)) || new Map()).values()][0]?.t0;
    check('M-note the NHL ejection baseline: a socket frame that carried no row of the ejected player starts none (his held row is from before the play); the next frame carrying his row does (before: the passed-along row started it)', /ejected/.test(String(w0)) && t0a == null && t0b === 442, { w0, t0a, t0b });
  }
  {
    // S-1: the whole box's time is cur.boxAt unless a frame without the game box moved it — a reading's box and bglSeed are whole boxes
    const F = (() => { const sv = o => Object.entries(o).map(([label, value]) => ({ label, value: String(value) }));
      const game = { id: 77, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'IND', name: 'Pacers' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, period: 1, periodName: '1st', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 20, homeTeamScore: 18, dateTime: new Date(Date.now() - 1800e3).toISOString() };
      const rec = { at: Date.now() - 6000e3, kind: 'pre', sport: 'nba', label: 'IND @ CLE', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, bar: 60, fracRaw: 1, pred: { summary: 's', projected_points: { away: 110, home: 112 }, team_picks: [], player_props: [], player_projections: [{ player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'PTS', value: 24, low: 16, high: 32 }] }], statOrder: ['PTS'], statLines: [] } };
      const box = [{ id: 1, teamId: 1, player: { firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv({ pts: 8 }) }, { id: 2, teamId: 2, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ pts: 6 }) }];
      const periods = [{ sequence: 1, label: '1st', awayTeamScore: 20, homeTeamScore: 18 }, { sequence: 2, label: '2nd', awayTeamScore: null, homeTeamScore: null }];
      const teamBox = [{ teamId: 1, statValues: sv({ pts: 20 }) }, { teamId: 2, statValues: sv({ pts: 18 }) }];
      return { game, rec, box, periods, teamBox }; })();
    const mk = () => { const urls = [], body = u => (/\/light$/.test(u) ? { game: F.game } : /\/stats$/.test(u) ? { playerBoxScores: F.box, gameBoxScore: { teamBoxScores: F.teamBox, periods: F.periods }, stats: { injuries: [] } } : {});
      const fetch = async (url, init = {}) => { urls.push(`${(init.method || 'GET').toUpperCase()} ${url}`); const b = body(String(url)); return { status: 200, ok: true, headers: { get: k => (/content-type/i.test(k) ? 'application/json' : null) }, json: async () => b, text: async () => JSON.stringify(b) }; };
      const Q = load(['liveCheck', 'wrappedFetch', 'cur', 'view', 'boxFromWs', 'readLiveBox0', 'bglSeed', 'bglSnap'], { settings: { minConf: 60, learn: false, apiKey: '', dailyBudget: 50, auto: true } }, { file: FILE, fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
      return { Q, urls }; };
    const prep = async (Q, urls) => { await Q.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); urls.length = 0;
      Object.assign(Q.cur, { watch: { id: 77, sport: 'nba' }, key: 'nba:77', sport: 'nba', data: F.rec, preds: { pre: F.rec, live: null, half: null, live2: null }, phase: 'done', game: F.game, gameAt: Date.now() - 70000, liveTeamBox: F.teamBox, liveBox: F.box, livePeriods: F.periods });
      Q.view.tab = 'players'; Q.view.open = true; };
    const statsOf = urls => urls.filter(u => /\/games\/77\/sport\/nba\/stats$/.test(u)).length;
    { const { Q, urls } = mk(); await prep(Q, urls);
      // an earlier rows-only frame, then a reading's own box put on screen 18 s ago (run()'s cur.boxAt)
      Q.cur.boxAt = Date.now() - 60000; await Q.readLiveBox0(Q.cur.watch, () => true, 'page', { st: { playerBoxScores: F.box, gameBoxScore: { teamBoxScores: F.teamBox, periods: F.periods }, stats: {} }, at: Date.now() - 50000 });
      Q.boxFromWs({ playerBoxScores: [{ ...F.box[0], statValues: [{ label: 'pts', value: '10' }] }] }, Date.now() - 40000); await new Promise(r => setTimeout(r, 5));
      Q.cur.boxAt = Date.now() - 18000; urls.length = 0;
      await Q.liveCheck();
      check('S-1a a reading\'s own box put on screen 18 s ago (run()\'s path), after an earlier rows-only frame: the live check reads the score, not the box (before: an extra /stats)', statsOf(urls) === 0 && urls.some(u => /\/light$/.test(u)), urls); }
    { const { Q, urls } = mk(); await prep(Q, urls);
      Q.bglSnap.set('nba:77', { at: Date.now() - 18000, game: F.game, stats: { playerBoxScores: F.box, gameBoxScore: { teamBoxScores: F.teamBox, periods: F.periods }, stats: { injuries: [] } }, statsAt: Date.now() - 18000, statsWhere: null });
      Q.cur.boxAt = 0; Q.bglSeed('nba:77'); urls.length = 0;
      await Q.liveCheck();
      check('S-1b coming back to a game kept up to date in the background (bglSeed, its box 18 s old): the live check reads no /stats again inside its window', Q.cur.boxAt > 0 && statsOf(urls) === 0, urls); }
    { const { Q, urls } = mk(); await prep(Q, urls);
      Q.cur.boxAt = Date.now() - 60000; await Q.readLiveBox0(Q.cur.watch, () => true, 'page', { st: { playerBoxScores: F.box, gameBoxScore: { teamBoxScores: F.teamBox, periods: F.periods }, stats: {} }, at: Date.now() - 50000 });
      Q.boxFromWs({ playerBoxScores: [{ ...F.box[0], statValues: [{ label: 'pts', value: '10' }] }] }, Date.now() - 5000); await new Promise(r => setTimeout(r, 5)); urls.length = 0;
      await Q.liveCheck();
      check('S-1c (M-N1 stays) a rows-only frame 5 s ago on a whole box 50 s old: still not the whole box — the live check reads /stats', statsOf(urls) === 1, urls); }
  }
  // ================================================================================================================================
  // Fix round 7 — the poll follows Real's own signs: fast only while Real shows something new for the game on screen
  // ================================================================================================================================
  {
    const perMin = (w, re, secs) => statsOf(w).length / (secs / 60);
    const a = world({ seconds: 180, scoreEvery: 7000 }), na = perMin(a, null, 180);
    check('R7a (guard) a clock that moves every second (Real\'s store): the poll at 4 s as built — 16+ box reads a minute (16.67 before this round)', na >= 16, +na.toFixed(2));
    const b = world({ seconds: 180, scoreEvery: 7000, batch: 30000 }), nb = perMin(b, null, 180), bs = (b.batches || []).filter(x => x[0] <= 170000);
    check('R7b Real\'s data in 30-second batches (clock, score and box together), its store on: about 5 box reads a minute — the 12-s rest and one or two after each batch (before: 14.67) — each batch\'s box on screen within 5 s', nb <= 6.5 && bs.length >= 5 && bs.every(x => x[1] != null && x[1] <= 5000), { perMin: +nb.toFixed(2), batches: bs });
    const d = world({ seconds: 120, scoreEvery: 0, dead: [0, 90], events: [[60000, 'ctx', 'Timeout']] }), sd = statsOf(d), inDead = sd.filter(r => r.at > 2000 && r.at < 59000), after = sd.filter(r => r.at >= 60000 && r.at < 61500);
    check('R7c a dead ball (the clock stopped, nothing new for 90 s): the box read every 12 s (1.70.10\'s cadence; before: every 4 s) — and a stoppage notice in it (a timeout at 60 s) brings a read at the next turn', min(gaps(inDead)) >= 11500 && after.length === 1, { dead: inDead.map(r => S6(r.at)), after: after.map(r => S6(r.at)) });
    // (fix round 8 — the last review's F1, F3 and F4: each fails on the round-7 build)
    const e = world({ seconds: 120, scoreEvery: 0, dead: [0, 120], events: [[30000, 'ctx', 'Timeout']] }), se = statsOf(e).filter(r => r.at >= 40000 && r.at < 120000);
    check('R7d the cap on a sign (LP_SIGN_MS): a notice in a dead ball, the box unchanged, brings the fast level for 12 s at most — from 40 s on the box is read every 12 s again (without the cap, or with it at a minute: every 4.2 s on)', se.length >= 5 && min(gaps(se)) >= 11500, se.map(r => S6(r.at)));
    const f = world({ seconds: 90, scoreEvery: 0, dead: [0, 90], events: [[30000, 'eph', 'Timeout']] }), sf = statsOf(f), at30 = sf.filter(r => r.at >= 30000 && r.at < 31500);
    check('R7e Real\'s stoppage notice by its words alone (additionalInfo.ephemeralInfo — no context, no timeout count moved) is a sign: a read at the next turn (before: none until the 12-s rest came round)', at30.length === 1, sf.map(r => S6(r.at)));
    const h = world({ seconds: 180, scoreEvery: 7000, batch: 30000 }), lw = (h.leaseW || []).map(at => ({ at }));
    check('R7f a resting poll keeps the lease it took: written again at its rest reads, never 45 s apart — it does not lapse (before: once, at its first fast read, then lapsed 45 s on)', lw.length >= 5 && Math.max(...gaps(lw)) < 45000, lw.map(x => S6(x.at)));
  }
  // ================================================================================================================================
  // Fix round 8, the re-check's note (R8-N1): the lease is renewed only at a read this tab really makes
  // ================================================================================================================================
  {
    const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
    try {
      const run = async (failAfter) => {
        const store = { settings: { totalsHigh: false, minConf: 60, apiKey: 'sk-ant-x', auto: false, learn: false, open: true } }; let fail = false; const reads = [];
        const fetch = async url => { const p = new URL(url).pathname; reads.push(p);
          if (fail && /\/stats$/.test(p)) return { status: 500, ok: false, headers: { get: () => null }, json: async () => ({}), text: async () => '{}', clone() { return this; } };
          const body = /\/stats$/.test(p) ? { playerBoxScores: [{ teamId: 1, player: { firstName: 'A', lastName: 'B' }, statValues: [{ label: 'pts', value: '4' }] }], gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } } : {};
          return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } }; };
        const B = load(['boxFastTick', 'cur', 'view', 'wrappedFetch'], store, { file: FILE, fetch, setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms, 3)), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
        await B.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
        const prop = { player: 'A B', market: 'Points', line: '10.5', pick: 'over', projection: 12, range_low: 8, range_high: 16, confidence: 70, reason: 'r', against: 'a' };
        const rec = { at: Date.now() - 600000, kind: 'pre', sport: 'nba', label: 'X @ Y', names: { a: ['X'], h: ['Y'] }, bar: 60, pred: { projected_points: { away: 100, home: 98 }, team_picks: [], player_props: [prop], player_projections: [], team_stats: [], period_points: [] } };
        Object.assign(B.cur, { key: 'nba:77', gameId: 77, sport: 'nba', watch: { id: 77, sport: 'nba' }, game: { id: 77, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamScore: 40, homeTeamScore: 38, period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 10 }, gameAt: Date.now(), data: rec, preds: { pre: rec, live: null, half: null, live2: null }, liveBox: [], livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now() - 25000, phase: 'done' }); B.view.open = true;
        const tk = () => { const g = B.cur.game; B.cur.game = { ...g, timeRemainingSeconds: (+g.timeRemainingSeconds + 59) % 60 }; }; // (Real's clock a second on: a sign)
        const step = async ms => { skew += ms; B.boxFastTick(); await new Promise(r => setTimeout(r, 25)); }, leaseAt = () => +(((store.livePollLease || {})['nba:77'] || {}).at) || 0;
        tk(); await step(0); tk(); await step(4500); const a0 = leaseAt(), n0 = reads.filter(x => /\/stats$/.test(x)).length; // (two fast reads: the lease taken)
        if (failAfter) { fail = true; tk(); await step(4500); } // (a read Real didn't answer: the poll rests a minute — boxFastRest)
        const n1 = reads.filter(x => /\/stats$/.test(x)).length;
        for (let i = 0; i < 13; i++) await step(3000); // (39 s with nothing new: the 12-s rest)
        return { a0, a1: leaseAt(), n0, n1, n2: reads.filter(x => /\/stats$/.test(x)).length };
      };
      const ok = await run(false), no = await run(true);
      check('R8-N1 (guard) resting and able to read: the box read every 12 s and the lease renewed at those reads (written again within 39 s)', ok.a0 > 0 && ok.n2 - ok.n1 >= 2 && ok.a1 > ok.a0, ok);
      // (Moved: the owner, Dec 31 2026: "Then find and fix other slow spots": a read Real didn't answer rests 5 s, then 20, then the minute)
      check('R8-N1 Real not answering: asked again 5 s and 20 s on, then a minute\'s rest (two reads at most in the 39 s), and the lease is not renewed by a read that failed: it lapses to a tab that can read', no.a0 > 0 && no.n2 - no.n1 >= 1 && no.n2 - no.n1 <= 2 && no.a1 === no.a0, no);
    } finally { Date.now = realNow; }
  }
  console.log(`${checks} checks, ${wrong} wrong`);
  process.exit(wrong ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
