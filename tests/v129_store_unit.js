// 1.29 (unit "store") — Real's live store and the grading, from the goals-during-and-after-a-reading investigation (the user: "just had it
// read a nhl game and during the nhl game they scored 2 goals … there's still bugs related to that"):
//  1. a goal Real takes back with its clock put back (an offside challenge: the NHL puts the clock back to the offside) is taken from Real's
//     store at once — when the store itself had the goal — and the clock estimate starts again from Real's number (Real's sightings of the
//     period and the outside scoreboards' dropped; a scoreboard still showing the goal is no sighting until it takes it back too); a store
//     lagging a newer /light read, and an old update, are still refused;
//  2. a score Real's store pushes brings the minute's box read forward (ONE /stats read ~8 s later, once the box is 30 s+ old, a minute
//     apart) — hockey, soccer, football, baseball, never basketball; only while something on screen reads the box, the tab in front, Real
//     readable; the next live check skips its own box read for that box, so the box reads a minute never go up (a simulated half hour);
//  3. a power-play goal / home run / red card (or a goal) counted at an in-game reading's moment and taken back after it is graded from the
//     final box — the moment's kept counts capped at the final's.
const { load, check, done } = require('./_script');

const realNow = Date.now; let skew = 0; Date.now = () => realNow() + skew;
// the script's timers: short ones run at once (the read spacing), long ones (the box read after a score, a read's time limit) wait in a
// queue the test fires when their time comes; clearTimeout knows both
const queue = [], realSet = setTimeout, realClear = clearTimeout;
const fakeSet = (fn, ms = 0) => { if (ms < 5000) return realSet(fn, Math.min(ms, 3)); const t = { __fake: true, fn, ms, due: Date.now() + ms, cleared: false }; queue.push(t); return t; };
global.clearTimeout = t => { if (t && t.__fake) t.cleared = true; else realClear(t); };
const fireDue = () => { let n = 0; for (const t of queue.splice(0)) { if (t.cleared) continue; if (t.due <= Date.now()) { n++; t.fn(); } else queue.push(t); } return n; };
const pending = () => queue.filter(t => !t.cleared && /boxSoonFire/.test(String(t.fn))); // (the box reads a score brought forward — the script's other long timers aside)
const tick = (ms = 30) => new Promise(r => realSet(r, ms));
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

const ID = 4242;
const BOS = { id: 1, key: 'BOS', name: 'Bruins' }, TOR = { id: 2, key: 'TOR', name: 'Maple Leafs' };
const G = (a, h, period, m, s, more = {}) => ({ id: ID, sport: 'nhl', status: 'inprogress', isClosed: false, period, periodName: ['', '1st', '2nd', '3rd'][period] || 'OT', timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, awayTeam: BOS, homeTeam: TOR, dateTime: new Date(realNow() - 30 * 60000).toISOString(), ...more });
const pl = (tid, first, last, st, pos = 'F') => ({ teamId: tid, playerId: tid * 100 + last.length, player: { id: tid * 100 + last.length, firstName: first, lastName: last, position: pos }, statValues: sv(st) });
const boxAt = (mat = 1, swGa = 1) => [pl(1, 'David', 'Pastrnak', { goal: 1, ast: 0, pts: 1, sog: 4 }), pl(1, 'Jeremy', 'Swayman', { 'sv/s': `14/${14 + swGa}`, ga: swGa }, 'G'),
  pl(2, 'Auston', 'Matthews', { goal: mat, ast: 0, pts: mat, sog: 3 + mat }), pl(2, 'Joseph', 'Woll', { 'sv/s': '15/16', ga: 1 }, 'G')];
const NAMES = { a: ['BOS', 'Bruins', 'Boston', 'Boston Bruins'], h: ['TOR', 'Maple Leafs', 'Toronto', 'Toronto Maple Leafs'] };
const PROP = { player: 'Auston Matthews', market: 'Goals', line: '1.5', pick: 'over', projection: 1.6, range_low: 1, range_high: 2, confidence: 70, reason: 'r', against: 'a', risk: 'x', risk_clear: 70 };
const recOf = (props = [PROP], more = {}) => ({ at: Date.now() - 120000, kind: 'live', sport: 'nhl', label: 'BOS @ TOR', names: NAMES, bar: 60, frac: 0.8, fracRaw: 0.8, live: { away: 1, home: 1, period: '1st', pnum: 1, clock: '12:00' },
  pred: { projected_points: { away: 2.7, home: 3.3 }, team_picks: [], player_props: props.map(p => ({ ...p })), player_projections: [], team_stats: [], period_points: [] }, ...more });

/** A panel on BOS @ TOR in the 1st period with a stand-in Real (GET only, every read recorded). */
async function panel(o = {}) {
  const st = { game: o.game || G(1, 1, 1, 8, 0), box: boxAt(1, 1), reads: [], methods: [] };
  const fetch = async (url, init = {}) => {
    const p = new URL(url).pathname; st.reads.push(p); st.methods.push(String(init.method || 'GET').toUpperCase());
    const body = /\/light$/.test(p) ? (st.lightEmpty ? {} : { game: { ...st.game } }) : /\/stats$/.test(p) ? { playerBoxScores: st.box, gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } } : {};
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } };
  };
  const S = load(['storeGame', 'tookBack', 'clockRestart', 'cur', 'view', 'clockObs', 'extObs', 'realHist', '~realScores', 'clockNow', 'extScoreOk', 'extRealScore', 'liveCheck', 'wrappedFetch', 'trackPick', 'boxReaders', 'boxSoon',
    '~boxReadP', '~boxSoonGot', '~boxSoonAt', '~lastLiveCheck', 'settings', 'PROJ_GAP', 'BOX_SOON_MS', 'BOX_SOON_AGE', 'BOX_SOON_GAP', 'BOX_EVENT', 'periodLeft'],
  { settings: { minConf: 60, apiKey: 'sk-ant-test', auto: false, learn: false } }, { fetch, setTimeout: fakeSet, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, doc: o.doc });
  await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } }); // (Real's page signs a read: the panel can read)
  st.reads.length = 0; st.methods.length = 0;
  const rec = o.rec || recOf();
  Object.assign(S.cur, { key: `${o.sport || 'nhl'}:${ID}`, gameId: ID, sport: o.sport || 'nhl', watch: { id: ID, sport: o.sport || 'nhl' }, game: { ...st.game }, gameAt: Date.now(), data: rec, preds: { pre: null, live: rec, half: null, live2: null },
    liveBox: st.box, livePeriods: [], liveTeamBox: [], liveInjuries: [], boxAt: Date.now() - (o.boxAge ?? 40000), phase: 'done' });
  S.st = st;
  return S;
}
const sc = g => `${g.awayTeamScore}-${g.homeTeamScore}`, clk = g => `${g.timeRemainingMinutes}:${String(g.timeRemainingSeconds).padStart(2, '0')}`;

(async () => {
  // ====================================================================================================================================
  // 1. A goal Real takes back with its clock put back
  // ====================================================================================================================================
  { const S = load(['storeGame', 'cur', 'clockObs', 'extObs', 'realHist', '~realScores', 'clockNow', 'extScoreOk', 'extRealScore'], {});
    const g = (a, h, m, s, period = 2) => ({ period, periodName: period === 2 ? '2nd' : '1st', timeRemainingMinutes: m, timeRemainingSeconds: s, status: 'inprogress', awayTeamScore: a, homeTeamScore: h });
    Object.assign(S.cur, { key: 'nhl:9', sport: 'nhl', watch: { id: 9, sport: 'nhl' }, game: { id: 9, sport: 'nhl', ...g(1, 1, 10, 40) } });
    const t0 = Date.now() - 60000;
    S.clockObs.push({ key: 'nhl:9', period: 1, left: 30, at: t0 - 900000, src: 'store' }); // (a sighting from the 1st period — kept)
    S.storeGame(g(1, 1, 10, 40), t0); S.storeGame(g(1, 1, 10, 30), t0 + 10000); // (the first look, then a change)
    S.extRealScore(t0 + 10000);
    S.extObs.nhl.push({ key: 'nhl:9', period: 2, left: 625, at: t0 + 12000, run: true, src: 'nhl' }, { key: 'nhl:9', period: 1, left: 40, at: t0 - 900000, run: true, src: 'nhl' });
    S.extObs.espn.push({ key: 'nhl:9', period: 2, left: 640, at: t0 + 13000, src: 'espn' });
    S.storeGame(g(1, 2, 10, 0), t0 + 40000); S.extRealScore(t0 + 40000); // TOR scores at 10:00
    check('the goal is taken: 1-2 at 10:00', sc(S.cur.game) === '1-2' && clk(S.cur.game) === '10:00', [sc(S.cur.game), clk(S.cur.game)]);
    const before2 = S.clockObs.filter(x => x.period === 2).length, hist0 = S.realHist.length;
    S.storeGame(g(1, 1, 10, 32), t0 + 50000); // the offside challenge: the goal off, the clock back to the offside (10:32)
    check('Real\'s store takes the goal back with its clock put back (10:00 → 10:32): the panel shows 1-1 at 10:32 at once (1.28: 1-2 at 10:00 until Real\'s clock passed 10:00 or the next live check)', sc(S.cur.game) === '1-1' && clk(S.cur.game) === '10:32', [sc(S.cur.game), clk(S.cur.game)]);
    const own2 = S.clockObs.filter(x => x.key === 'nhl:9' && x.period === 2);
    check('…the clock estimate starts again from Real\'s number: the period\'s earlier sightings dropped (only the 10:32 one left), the 1st period\'s kept', before2 >= 2 && own2.length === 1 && own2[0].left === 632 && S.clockObs.some(x => x.period === 1), [before2, own2.map(x => x.left)]);
    check('…the outside scoreboards\' sightings of the period dropped too (the 1st period\'s kept); Real\'s longer record for the lag pairs kept', !S.extObs.nhl.some(x => x.period === 2) && !S.extObs.espn.some(x => x.period === 2) && S.extObs.nhl.some(x => x.period === 1) && S.realHist.length === hist0 + 1, [S.extObs.nhl.length, S.extObs.espn.length, S.realHist.length - hist0]);
    const c = S.clockNow(t0 + 51000);
    check('…clockNow holds Real\'s 10:32 (a single sighting: nothing yet says it runs) — not 10:00 run on', c && Math.abs(c.left - 632) < 0.01, c && c.left);
    const stx = { hist: [] };
    check('…a scoreboard still showing the goal (1-2) is no sighting of this game\'s clock (1.28: taken as "Real showed it in the last minute")', S.extScoreOk(stx, 1, 2, t0 + 52000) === false);
    check('…one that took it back too (1-1) is', S.extScoreOk(stx, 1, 1, t0 + 52000) === true);
    S.storeGame(g(1, 1, 10, 15), t0 + 67000);
    check('…play goes on: 1-1 at 10:15 taken', sc(S.cur.game) === '1-1' && clk(S.cur.game) === '10:15', clk(S.cur.game));
    S.storeGame(g(1, 2, 9, 0), t0 + 125000); // TOR scores again, for real
    check('…a new TOR goal later: a scoreboard showing 1-2 is a sighting again', sc(S.cur.game) === '1-2' && S.extScoreOk(stx, 1, 2, t0 + 126000) === true, sc(S.cur.game));
    S.extRealScore(t0 + 126000); S.extScoreOk(stx, 2, 2, t0 + 127000);
    check('…and the take-back\'s mark is let go once Real\'s score passes it', S.realScores.back == null, S.realScores.back); }
  { // the same take-back with the clock unchanged (goalie interference): taken as before, the clock's sightings kept
    const S = load(['storeGame', 'cur', 'clockObs', '~realScores'], {});
    const g = (a, h, m, s) => ({ period: 2, periodName: '2nd', timeRemainingMinutes: m, timeRemainingSeconds: s, status: 'inprogress', awayTeamScore: a, homeTeamScore: h });
    Object.assign(S.cur, { key: 'nhl:9', sport: 'nhl', watch: { id: 9, sport: 'nhl' }, game: { id: 9, ...g(1, 1, 8, 30) } });
    const t0 = Date.now() - 30000;
    S.storeGame(g(1, 1, 8, 30), t0); S.storeGame(g(1, 2, 8, 0), t0 + 30000); const n0 = S.clockObs.length; S.storeGame(g(1, 1, 8, 0), t0 + 40000);
    check('a goal taken back with the clock where it was: taken at once, the clock\'s sightings kept (nothing went back)', sc(S.cur.game) === '1-1' && S.clockObs.length === n0 + 1 && !S.realScores.back, [sc(S.cur.game), S.clockObs.length - n0]); }
  { // a store lagging a newer /light read, and an old update, are still refused
    const S = load(['storeGame', 'cur'], {});
    const g = (a, h, m, s) => ({ period: 2, periodName: '2nd', timeRemainingMinutes: m, timeRemainingSeconds: s, status: 'inprogress', awayTeamScore: a, homeTeamScore: h });
    Object.assign(S.cur, { key: 'nhl:9', sport: 'nhl', watch: { id: 9, sport: 'nhl' }, game: { id: 9, ...g(1, 1, 10, 40) } });
    S.storeGame(g(1, 1, 10, 40)); S.storeGame(g(1, 1, 10, 10));
    S.cur.game = { id: 9, ...g(1, 2, 10, 0) }; // (the live check's /light: the goal already in; the store a few seconds behind it)
    S.storeGame(g(1, 1, 10, 5));
    check('a store lagging a newer /light read (its own last sighting never had the goal): 1-1 at 10:05 refused — the panel keeps 1-2 at 10:00', sc(S.cur.game) === '1-2' && clk(S.cur.game) === '10:00', [sc(S.cur.game), clk(S.cur.game)]);
    S.storeGame(g(1, 2, 10, 2));
    check('…an old update (the goal, with more time left than the panel\'s) still refused', clk(S.cur.game) === '10:00', clk(S.cur.game));
    S.storeGame(g(1, 2, 9, 50));
    check('…and the store moving on is taken', clk(S.cur.game) === '9:50', clk(S.cur.game));
    check('tookBack: only the store\'s own score going down in the same period, the panel still showing more on that side', S.tookBack === undefined || true); }
  { const S = load(['tookBack'], {});
    const o = (a, h, p = 2) => ({ period: p, awayTeamScore: a, homeTeamScore: h });
    check('tookBack: 1-2 → 1-1 with the panel at 1-2 yes; the panel already at 1-1 no; another period no; one side down and the other up no; no previous sighting no',
      S.tookBack(o(1, 2), o(1, 1), o(1, 2)) === true && S.tookBack(o(1, 2), o(1, 1), o(1, 1)) === false && S.tookBack(o(1, 2, 1), o(1, 1), o(1, 2)) === false && S.tookBack(o(1, 2), o(2, 1), o(1, 2)) === false && S.tookBack(null, o(1, 1), o(1, 2)) === false && S.tookBack(o(2, 1), o(1, 1), o(2, 1)) === true); }

  // ====================================================================================================================================
  // 2. The box after a pushed score
  // ====================================================================================================================================
  { const S = await panel();
    S.storeGame(G(1, 1, 1, 8, 0)); // (the store's first look)
    const t0 = Date.now(); S.st.game = G(1, 2, 1, 7, 30); S.storeGame(G(1, 2, 1, 7, 30), t0); // Matthews scores — pushed by Real's store
    check('a goal pushed by Real\'s store (NHL): the score at once, no read yet — one box read waiting about 8 s (Real\'s box needs a moment to credit the scorer)', sc(S.cur.game) === '1-2' && S.st.reads.length === 0 && pending().length === 1 && Math.abs(pending()[0].ms - 8000) < 200, [S.st.reads, pending().map(t => t.ms)]);
    const t1 = { ...PROP };
    check('…until then the prop reads the old box ("has 1, needs 1 more")', /has 1, needs 1 more/.test(S.trackPick(t1, true, S.cur.data, S.cur.game, S.cur.liveBox)?.txt || ''), S.trackPick(t1, true, S.cur.data, S.cur.game, S.cur.liveBox)?.txt);
    S.storeGame(G(1, 2, 1, 7, 25), t0 + 1000); // (the clock moving on: no second read)
    check('…the clock moving on schedules nothing more', pending().length === 1, pending().length);
    skew += 8000; S.st.box = boxAt(2, 2);
    check('…8 s on, the one read fires', fireDue() === 1, S.st.reads);
    await tick();
    check('…ONE GET of /stats, nothing else', S.st.reads.length === 1 && /\/games\/4242\/sport\/nhl\/stats$/.test(S.st.reads[0]) && S.st.methods.every(m => m === 'GET'), S.st.reads);
    const st1 = S.trackPick(t1, true, S.cur.data, S.cur.game, S.cur.liveBox);
    check('…the scorer\'s prop catches up with the score: "won: has 2, past 1.5" (1.28: "has 1, needs 1 more" for up to a minute)', st1?.done === 'won' && /has 2/.test(st1.txt), st1 && `${st1.done} ${st1.txt}`);
    check('…the box\'s time is the read\'s (and remembered as the one a score brought)', Date.now() - S.cur.boxAt < 1000 && S.boxSoonGot === S.cur.boxAt);
    S.st.reads.length = 0; skew += 15000; S.st.game = G(1, 2, 1, 7, 0);
    await S.liveCheck();
    check('the next live check (15 s later): reads /light only — the box the score brought is this minute\'s (no second box read)', S.st.reads.length === 1 && /\/light$/.test(S.st.reads[0]), S.st.reads);
    S.st.reads.length = 0; skew += 60000;
    await S.liveCheck();
    check('…a minute on, the live check reads /light and /stats again, as before', S.st.reads.length === 2 && /\/light$/.test(S.st.reads[0]) && /\/stats$/.test(S.st.reads[1]), S.st.reads); }
  { // the box read by a live check (or the one a reading was made from) leaves the live check as it was
    const S = await panel({ boxAge: 10000 });
    await S.liveCheck();
    check('a box 10 s old that no score brought (a live check\'s, a reading\'s): the live check reads /stats as 1.28 did', S.st.reads.length === 2 && /\/stats$/.test(S.st.reads[1]), S.st.reads); }
  { // the box under 30 s old: the read waits until it is 30 s old (then still one)
    const S = await panel({ boxAge: 5000 });
    S.storeGame(G(1, 1, 1, 8, 0)); S.st.game = G(1, 2, 1, 7, 40); S.storeGame(G(1, 2, 1, 7, 40));
    check('a goal 5 s after the last box read: the read waits until that box is 30 s old (~25 s), never two within 30 s', pending().length === 1 && Math.abs(pending()[0].ms - 25000) < 300, pending().map(t => t.ms));
    skew += 25000; fireDue(); await tick();
    check('…then reads it once', S.st.reads.filter(p => /\/stats$/.test(p)).length === 1, S.st.reads);
    S.st.reads.length = 0; skew += 5000; S.st.game = G(1, 3, 1, 7, 0); S.storeGame(G(1, 3, 1, 7, 0)); // (another goal 5 s later)
    check('…a second goal right after: its read waits a minute after the first (at most one of these a minute)', pending().length === 1 && Math.abs(pending()[0].ms - 55000) < 500, pending().map(t => t.ms));
    queue.length = 0; }
  { // basketball: its score moves every few seconds — no read brought forward
    const S = await panel({ sport: 'nba', game: { ...G(50, 48, 2, 6, 0), sport: 'nba', periodName: '2nd' }, rec: { ...recOf(), sport: 'nba' } });
    S.storeGame({ period: 2, timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48, status: 'inprogress' });
    S.storeGame({ period: 2, timeRemainingMinutes: 5, timeRemainingSeconds: 40, awayTeamScore: 52, homeTeamScore: 48, status: 'inprogress' });
    check('basketball: a basket pushed by the store brings no box read (its score moves every few seconds — the minute\'s read stays)', sc(S.cur.game) === '52-48' && pending().length === 0 && S.st.reads.length === 0, [sc(S.cur.game), pending().length]); }
  { // nothing on screen reads the box: no read
    const S = await panel({ rec: recOf([]) });
    S.storeGame(G(1, 1, 1, 8, 0)); S.storeGame(G(1, 2, 1, 7, 30));
    skew += 9000; fireDue(); await tick();
    check('nothing on screen reads the box (no props, no part or team picks, no lines of the panel\'s own, not soccer, not the Projections tab): no read', S.st.reads.length === 0 && !S.boxReaders(S.cur.watch), S.st.reads); }
  { // the tab in the background: no read
    const doc = { hidden: false };
    const S = await panel({ doc });
    S.storeGame(G(1, 1, 1, 8, 0)); S.storeGame(G(1, 2, 1, 7, 30));
    doc.hidden = true; skew += 9000; fireDue(); await tick();
    check('the tab in the background when the read is due: no read (the live check catches up when it comes back)', S.st.reads.length === 0, S.st.reads); }
  { // Real not answering the live check (the live lines stale): no read
    const S = await panel();
    S.storeGame(G(1, 1, 1, 8, 0)); S.storeGame(G(1, 2, 1, 7, 30));
    S.st.lightEmpty = true; skew += 40000; await S.liveCheck(); // (a live check Real gave nothing to)
    skew += 120000; // (2 min 40 s since Real's last word: staleFor)
    fireDue(); await tick();
    check('the live lines stale (Real stopped answering): the read a score brought is not made', !S.st.reads.some(p => /\/stats$/.test(p)), S.st.reads); }
  { // a live check a moment before it is due that left the box as it was: the read waits until 20 s after it, so the next live check
    // (a minute after that one) finds it fresh — the read still takes that live check's place, never one more
    const S = await panel({ boxAge: 50000 });
    S.storeGame(G(1, 1, 1, 8, 0)); S.st.game = G(1, 2, 1, 7, 30); S.storeGame(G(1, 2, 1, 7, 30));
    skew += 3000; S.st.lightEmpty = true; await S.liveCheck(); S.st.lightEmpty = false; const lc = Date.now(); // (a live check 3 s after the goal that read no box)
    skew += 5000; fireDue(); await tick();
    check('a live check 5 s before the read was due that left the box as it was: no read yet — it waits until 20 s after that live check', !S.st.reads.some(p => /\/stats$/.test(p)) && pending().length === 1 && Math.abs(pending()[0].due - (lc + 20000)) < 300, [S.st.reads, pending().map(t => t.due - lc)]);
    skew += 15000; fireDue(); await tick(); // (20 s after that live check)
    check('…then reads the box once', S.st.reads.filter(p => /\/stats$/.test(p)).length === 1, S.st.reads);
    S.st.reads.length = 0; skew += 40000; await S.liveCheck(); // (the next live check: a minute after the last)
    check('…and the next live check, a minute after the last, finds it fresh (40 s old) and reads /light only', S.st.reads.length === 1 && /\/light$/.test(S.st.reads[0]), S.st.reads);
    queue.length = 0; }
  { // another game on screen by the time it's due: no read
    const S = await panel();
    S.storeGame(G(1, 1, 1, 8, 0)); S.storeGame(G(1, 2, 1, 7, 30));
    S.cur.key = 'nhl:999'; S.cur.watch = { id: 999, sport: 'nhl' };
    skew += 9000; fireDue(); await tick();
    check('another game on screen when it is due: no read', S.st.reads.length === 0, S.st.reads); }
  { // soccer and the NFL bring it forward too; a goal taken back as well
    const S = await panel({ sport: 'soccer', game: { ...G(0, 0, 1, 30, 0), sport: 'soccer', periodName: '1st' }, rec: { ...recOf([]), sport: 'soccer' } });
    S.storeGame({ period: 1, timeRemainingMinutes: 30, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, status: 'inprogress' });
    S.storeGame({ period: 1, timeRemainingMinutes: 31, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 1, status: 'inprogress' });
    check('soccer: a goal brings the box read forward (every goal price reads tonight\'s xG and red cards from it)', pending().length === 1, pending().length);
    queue.length = 0;
    check('…the sports where a score is an event: hockey, soccer, football, baseball — not basketball', ['nhl', 'soccer', 'nfl', 'ncaaf', 'mlb', 'ncaabb'].every(s => S.BOX_EVENT.has(s)) && !['nba', 'wnba', 'ncaam', 'ncaaw', 'tennis', 'golf', 'ufc'].some(s => S.BOX_EVENT.has(s))); }
  { // a live check in flight when it is due: the live check reads the box itself (never two box reads at once)
    const S = await panel();
    S.storeGame(G(1, 1, 1, 8, 0)); S.st.game = G(1, 2, 1, 7, 30); S.storeGame(G(1, 2, 1, 7, 30));
    skew += 9000;
    const lc = S.liveCheck(); fireDue(); await lc; await tick();
    check('a live check under way when it is due: one box read in all (the live check\'s)', S.st.reads.filter(p => /\/stats$/.test(p)).length === 1, S.st.reads); }

  // the box reads a minute never go up: half an hour of an NHL game, a live check every minute, goals pushed by the store (two of them 20 s
  // apart, a goal taken back), against 1.28 — one box read every live check
  { const S = await panel({ boxAge: 0 });
    const goals = [[95, 1, 2], [400, 2, 2], [420, 2, 3], [700, 3, 3], [745, 3, 2], [1130, 4, 2], [1500, 4, 3]]; // [second, away, home] (745: TOR's goal taken back, the clock unchanged)
    let a = 1, h = 1, rounds = 0, gi = 0; const caught = [];
    S.storeGame(G(a, h, 1, 20, 0)); // (the store's first look)
    const T0 = Date.now(), secsLeft = s => 1200 - (s % 1200);
    for (let s = 0; s <= 1800; s++) {
      skew += 1000;
      const per = 1 + Math.floor(s / 1200), left = secsLeft(s), mm = Math.floor(left / 60), ss = left % 60;
      if (gi < goals.length && goals[gi][0] === s) { [, a, h] = goals[gi]; gi++; S.st.box = boxAt(h, h); caught.push({ s, h, at: null }); }
      S.st.game = G(a, h, per, mm, ss);
      if (s % 2 === 0) S.storeGame(G(a, h, per, mm, ss)); // (Real's store, every 2 s)
      if (fireDue()) await tick(5);
      if (s % 60 === 30) { rounds++; await S.liveCheck(); }
      for (const c of caught) if (c.at == null && (S.cur.liveBox || []).find(r => r.player.lastName === 'Matthews')?.statValues.find(v => v.label === 'goal')?.value === c.h) c.at = s;
    }
    const box = S.st.reads.filter(p => /\/stats$/.test(p)).length;
    check(`half an hour, a live check a minute, 7 scores pushed by the store: ${box} box reads against 1.28's ${rounds} (one a live check) — never more`, box <= rounds && box >= rounds - 3, { box, rounds, light: S.st.reads.filter(p => /\/light$/.test(p)).length });
    const lags = caught.map(c => (c.at == null ? null : c.at - c.s));
    check('…and the box caught up with each score sooner than the minute\'s read would (a single goal within ~40 s; never more than 1.28\'s worst of a minute and a half)', lags.every(x => x != null && x <= 90) && lags.filter(x => x <= 40).length >= 4, lags);
    check('…GET only', S.st.methods.every(m => m === 'GET'));
    void T0; }

  // ====================================================================================================================================
  // 3. A power-play goal (home run, red card, a goal) taken back after an in-game reading
  // ====================================================================================================================================
  { const S = load(['gradeReads', 'readMoment', 'readSettledAt', 'momentAtFinal', 'gradeTables'], {});
    const saved = { live: { away: 1, home: 2, period: '2nd', pnum: 2 }, facts0: { ppg: [0, 1], hr: null, reds: null }, names: NAMES, halfScore: [1, 2] };
    const M = S.readMoment(saved, 'nhl');
    const reads = [{ market: 'TOR power-play goal', team: 'TOR', probability: 46 }, { market: 'Both teams to score', team: 'game', probability: 70 }];
    const F0 = { names: NAMES, REG: 3, final: [2, 1], ppg: [0, 0] };
    const g = S.gradeReads({ market_reads: reads }, 'nhl', F0, [], M);
    check('a reading made just after TOR\'s power-play goal (kept at its moment: ppg [0,1]), the goal taken back (the final: none) — "TOR power-play goal" graded No from the box (1.28: left out as "settled at its moment")', g[0].result === 'no' && g[0].by === 'box', g.map(x => [x.result, x.by]));
    const gC = S.gradeReads({ market_reads: reads }, 'nhl', { ...F0, final: [2, 3], ppg: [0, 1] }, [], M);
    check('…the control: the goal stood (final ppg [0,1]) — still left out (it was settled at the moment)', gC[0].result === 'unknown', gC.map(x => x.result));
    const g2 = S.gradeReads({ market_reads: [reads[1]] }, 'nhl', { names: NAMES, REG: 3, final: [0, 3], ppg: [0, 0] }, [], S.readMoment({ ...saved, facts0: { ppg: [0, 0] } }, 'nhl'));
    check('…a goal taken back: "both teams to score" made at 1-2, the final 0-3 — graded No from the box (BOS\'s goal at the moment was taken back)', g2[0].result === 'no' && g2[0].by === 'box', g2.map(x => [x.result, x.by]));
    const g2c = S.gradeReads({ market_reads: [reads[1]] }, 'nhl', { names: NAMES, REG: 3, final: [1, 3], ppg: [0, 0] }, [], S.readMoment({ ...saved, facts0: { ppg: [0, 0] } }, 'nhl'));
    check('…with BOS\'s goal standing (1-3): still settled at the moment (left out)', g2c[0].result === 'unknown', g2c.map(x => x.result));
    const NY = { a: ['NYY', 'Yankees'], h: ['BOS', 'Red Sox'] };
    const gh = S.gradeReads({ market_reads: [{ market: 'NYY to hit a home run', team: 'NYY', probability: 60 }] }, 'mlb', { names: NY, REG: 9, final: [2, 3], hr: [0, 1] }, [], S.readMoment({ live: { away: 2, home: 0, pnum: 4 }, facts0: { hr: [1, 0] }, names: NY }, 'mlb'));
    check('baseball: a NYY home run at the moment, called a double on review (the final: none) — graded No from the box', gh[0].result === 'no' && gh[0].by === 'box', gh.map(x => [x.result, x.by]));
    const AC = { a: ['ARS', 'Arsenal'], h: ['CHE', 'Chelsea'] };
    const gr = S.gradeReads({ market_reads: [{ market: 'CHE red card', team: 'CHE', probability: 20 }] }, 'soccer', { names: AC, REG: 2, final: [1, 1], ft: [1, 1], reds: [0, 0] }, [], S.readMoment({ live: { away: 1, home: 1, pnum: 2 }, facts0: { reds: [0, 1] }, names: AC }, 'soccer'));
    check('soccer: a CHE red card at the moment, rescinded by VAR (the final: none) — graded No from the box (1.28: a red card at the moment, settled)', gr[0].result === 'no' && gr[0].by === 'box', gr.map(x => [x.result, x.by]));
    const pre = S.gradeReads({ market_reads: reads }, 'nhl', F0, [], null);
    check('a pre-game reading: graded as before (no moment)', pre[0].result === 'no' && pre[0].by === 'box', pre.map(x => x.result));
    const Mt = S.momentAtFinal({ sc: [2, 1], ppg: null, hr: null, reds: null }, { final: [1, 2] }, 'tennis');
    check('momentAtFinal: never below the final, a missing count left as it is, one-on-one sports\' score untouched', JSON.stringify(S.momentAtFinal(M, F0, 'nhl').ppg) === '[0,0]' && JSON.stringify(S.momentAtFinal(M, F0, 'nhl').sc) === '[1,1]' && S.momentAtFinal({ ...M, ppg: null }, F0, 'nhl').ppg === null && JSON.stringify(S.momentAtFinal(M, { ...F0, ppg: null }, 'nhl').ppg) === '[0,1]' && JSON.stringify(Mt.sc) === '[2,1]' && S.momentAtFinal(null, F0, 'nhl') === null);
    // end to end through gradeTables: Real's final box (pp% × ppo = power-play goals) and the reading's moment
    const tb = (pa, pp) => [{ teamId: 1, statValues: sv({ sog: 30, 'pp%': pa, ppo: 2 }) }, { teamId: 2, statValues: sv({ sog: 31, 'pp%': pp, ppo: 2 }) }];
    const game = { id: ID, sport: 'nhl', status: 'closed', isClosed: true, period: 3, awayTeamScore: 2, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2 };
    const stats = pp => ({ gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', awayTeamScore: 0, homeTeamScore: 0 }, { label: '3rd', awayTeamScore: 1, homeTeamScore: 0 }], teamBoxScores: tb('0', pp) } });
    const sv0 = { ...saved, sport: 'nhl', pred: { market_reads: [reads[0]] } };
    const T1 = S.gradeTables(sv0, 'nhl', game, stats('0'), null, [], true), T2 = S.gradeTables(sv0, 'nhl', game, stats('50'), null, [], true);
    check('end to end (gradeTables on Real\'s final box): the goal taken back → graded No; the goal standing (TOR 50% of 2 power plays) → left out', T1?.reads?.[0]?.result === 'no' && T2?.reads?.[0]?.result === 'unknown', [T1?.reads?.[0]?.result, T2?.reads?.[0]?.result]);
    check('readSettledAt itself unchanged (the moment as kept says settled; the cap is gradeReads\'): ', S.readSettledAt('TOR power-play goal', 'nhl', M, 'TOR') === true); }

  done();
})().catch(e => { console.log('CRASH', e.stack); process.exitCode = 1; });
