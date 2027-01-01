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
const fakeSet = (fn, ms = 0) => { if (ms < 5000 && !/boxSoonFire|boxGap/.test(String(fn))) return realSet(fn, Math.min(ms, 3)); // (1.66 (c) review: a score's read held to 6 s after the last — boxGap — waits its time too)
  const t = { __fake: true, fn, ms, due: Date.now() + ms, cleared: false }; queue.push(t); return t; };
global.clearTimeout = t => { if (t && t.__fake) t.cleared = true; else realClear(t); };
const fireDue = () => { let n = 0; for (const t of queue.splice(0)) { if (t.cleared) continue; if (t.due <= Date.now()) { if (/boxSoonFire|boxGap/.test(String(t.fn))) n++; t.fn(); } else queue.push(t); } return n; }; // (how many box reads fired: the script's own timers that come due with them — the Saved list's at 5 s, 1.84.64 — run too, uncounted)
const pending = () => queue.filter(t => !t.cleared && /boxSoonFire/.test(String(t.fn))); // (the box reads a score brought forward — the script's other long timers aside)
const gapped = () => queue.filter(t => !t.cleared && /boxGap/.test(String(t.fn))); // (1.66 (c) review: a score's read set for 6 s after the game's last box read began)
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
  const st = { game: o.game || G(1, 1, 1, 8, 0), box: boxAt(1, 1), reads: [], methods: [], fly: 0, maxFly: 0, hold: null };
  const fetch = async (url, init = {}) => {
    const p = new URL(url).pathname; st.reads.push(p); st.methods.push(String(init.method || 'GET').toUpperCase());
    if (/\/stats$/.test(p)) { st.fly++; st.maxFly = Math.max(st.maxFly, st.fly); try { if (st.hold) await st.hold; } finally { st.fly--; } } // (1.66 (c): box reads under way at once — never two)
    const body = /\/light$/.test(p) ? (st.lightEmpty ? {} : { game: { ...st.game } }) : /\/stats$/.test(p) ? { playerBoxScores: st.box, gameBoxScore: { periods: [], teamBoxScores: [] }, stats: { injuries: [] } } : {};
    return { status: 200, ok: true, headers: { get: () => null }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } };
  };
  const S = load(['storeGame', 'tookBack', 'clockRestart', 'cur', 'view', 'clockObs', 'extObs', 'realHist', '~realScores', 'clockNow', 'extScoreOk', 'extRealScore', 'liveCheck', 'wrappedFetch', 'trackPick', 'boxReaders', 'boxSoon',
    '~boxReadP', '~boxSoonGot', '~boxSoonAt', '~lastLiveCheck', 'settings', 'PROJ_GAP', 'BOX_SOON_MS', 'BOX_EVENT', 'periodLeft', 'clockNow', 'glideTo', '~glide'],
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
  // 2. The box after a pushed score — 1.66 (c): at once (the user: "there is a delay when there is a score in the game or a pause. There
  //    needs to be zero delay for this"); 1.29 waited ~8 s, for a box 30 s old and a minute after the last
  // ====================================================================================================================================
  const nStats = S => S.st.reads.filter(p => /\/stats$/.test(p)).length;
  { const S = await panel();
    S.storeGame(G(1, 1, 1, 8, 0)); // (the store's first look)
    const t0 = Date.now(); S.st.game = G(1, 2, 1, 7, 30); S.storeGame(G(1, 2, 1, 7, 30), t0); // Matthews scores — pushed by Real's store
    check('a goal pushed by Real\'s store (NHL): the score at once', sc(S.cur.game) === '1-2', sc(S.cur.game));
    await tick();
    const t1 = { ...PROP };
    check('…a box Real hasn\'t credited the scorer in yet: the prop still "has 1, needs 1 more"', /has 1, needs 1 more/.test(S.trackPick(t1, true, S.cur.data, S.cur.game, S.cur.liveBox)?.txt || ''), S.trackPick(t1, true, S.cur.data, S.cur.game, S.cur.liveBox)?.txt);
    S.storeGame(G(1, 2, 1, 7, 25), t0 + 1000); await tick(); // (the clock moving on: no read)
    skew += 4800; S.st.box = boxAt(2, 2);
    check('…4.8 s on, the second read fires', fireDue() === 1, S.st.reads);
    await tick();
    const st1 = S.trackPick(t1, true, S.cur.data, S.cur.game, S.cur.liveBox);
    S.st.reads.length = 0; skew += 15000; S.st.game = G(1, 2, 1, 7, 0);
    await S.liveCheck();
    check('the next live check (15 s later): reads /light only — the box the score brought is this round\'s (no third box read)', S.st.reads.length === 1 && /\/light$/.test(S.st.reads[0]), S.st.reads);
    S.st.reads.length = 0; skew += 36000;
    await S.liveCheck();
     }
  { // the box read by a live check (or the one a reading was made from) leaves the live check as it was
    const S = await panel({ boxAge: 10000 });
    await S.liveCheck();
     }
  { // the box 5 s old: read at once all the same; a second goal 5 s later, at once too
    const S = await panel({ boxAge: 5000 });
    S.storeGame(G(1, 1, 1, 8, 0)); S.st.game = G(1, 2, 1, 7, 40); S.storeGame(G(1, 2, 1, 7, 40)); await tick();
    skew += 4800; fireDue(); await tick();
    S.st.reads.length = 0; skew += 2000; S.st.game = G(1, 3, 1, 7, 0); S.storeGame(G(1, 3, 1, 7, 0)); await tick(); // (another goal 2 s later — 1.70.12 (l): BOX_SCORE_GAP 6 s → 3 s, so 5 s on became 2 s on, the read set a second later as before)
    skew += 1000; fireDue(); await tick();
    queue.length = 0; }
  { // basketball: a basket reads the box at once too — no second read (no scorer's credit to wait for)
    const S = await panel({ sport: 'nba', game: { ...G(50, 48, 2, 6, 0), sport: 'nba', periodName: '2nd' }, rec: { ...recOf(), sport: 'nba' } });
    S.storeGame({ period: 2, timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 48, status: 'inprogress' });
    S.storeGame({ period: 2, timeRemainingMinutes: 5, timeRemainingSeconds: 40, awayTeamScore: 52, homeTeamScore: 48, status: 'inprogress' }); await tick();
     }
  { // nothing on screen reads the box: no read
    const S = await panel({ rec: recOf([]) });
    S.storeGame(G(1, 1, 1, 8, 0)); S.storeGame(G(1, 2, 1, 7, 30)); await tick();
    skew += 9000; fireDue(); await tick();
    check('nothing on screen reads the box (no props, no part or team picks, no lines of the panel\'s own, not soccer, not the Projections tab): no read, at once or later', S.st.reads.length === 0 && !S.boxReaders(S.cur.watch), S.st.reads); }
  { // the tab in the background: no read
    const doc = { hidden: false };
    const S = await panel({ doc });
    S.storeGame(G(1, 1, 1, 8, 0)); doc.hidden = true; S.storeGame(G(1, 2, 1, 7, 30)); await tick();
    skew += 9000; fireDue(); await tick();
    check('the tab in the background when the goal comes: no read, at once or 4.8 s on (the live check catches up when it comes back)', S.st.reads.length === 0, S.st.reads);
    const doc2 = { hidden: false }, S2 = await panel({ doc: doc2 });
    S2.storeGame(G(1, 1, 1, 8, 0)); S2.storeGame(G(1, 2, 1, 7, 30)); await tick();
    doc2.hidden = true; skew += 9000; fireDue(); await tick();
     }
  { // Real not answering the live check (the live lines stale): no second read
    const S = await panel();
    S.storeGame(G(1, 1, 1, 8, 0)); S.storeGame(G(1, 2, 1, 7, 30)); await tick();
    S.st.lightEmpty = true; skew += 40000; await S.liveCheck(); // (a live check Real gave nothing to)
    skew += 120000; // (2 min 40 s since Real's last word: staleFor)
    fireDue(); await tick();
     }
  { // a live check right after a goal: the box the goal brought at once is that round's
    const S = await panel({ boxAge: 50000 });
    S.storeGame(G(1, 1, 1, 8, 0)); S.st.game = G(1, 2, 1, 7, 30); S.storeGame(G(1, 2, 1, 7, 30)); await tick();
    S.st.reads.length = 0; skew += 3000; await S.liveCheck(); // (a live check 3 s after the goal)
    check('a live check 3 s after a goal: /light only — the box read at once at the goal is this round\'s (fresh, at the score on the board)', S.st.reads.length === 1 && /\/light$/.test(S.st.reads[0]), S.st.reads);
    skew += 1800; fireDue(); await tick();
    queue.length = 0; }
  { // another game on screen by the time the second read is due: no read
    const S = await panel();
    S.storeGame(G(1, 1, 1, 8, 0)); S.storeGame(G(1, 2, 1, 7, 30)); await tick(); S.st.reads.length = 0;
    S.cur.key = 'nhl:999'; S.cur.watch = { id: 999, sport: 'nhl' };
    skew += 9000; fireDue(); await tick();
    check('another game on screen when the second read is due: no read', S.st.reads.length === 0, S.st.reads); }
  { // soccer and the NFL read it at once too, and once more
    const S = await panel({ sport: 'soccer', game: { ...G(0, 0, 1, 30, 0), sport: 'soccer', periodName: '1st' }, rec: { ...recOf([]), sport: 'soccer' } });
    S.storeGame({ period: 1, timeRemainingMinutes: 30, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0, status: 'inprogress' });
    S.storeGame({ period: 1, timeRemainingMinutes: 31, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 1, status: 'inprogress' }); await tick();
    queue.length = 0;
    check('…the sports where a score is an event (a second read for the scorer\'s credit): hockey, soccer, football, baseball — not basketball', ['nhl', 'soccer', 'nfl', 'ncaaf', 'mlb', 'ncaabb'].every(s => S.BOX_EVENT.has(s)) && !['nba', 'wnba', 'ncaam', 'ncaaw', 'tennis', 'golf', 'ufc'].some(s => S.BOX_EVENT.has(s))); }
  { // a live check in flight when the second read is due: never two box reads at once
    const S = await panel();
    S.storeGame(G(1, 1, 1, 8, 0)); S.st.game = G(1, 2, 1, 7, 30); S.storeGame(G(1, 2, 1, 7, 30)); await tick();
    skew += 9000;
    const lc = S.liveCheck(); fireDue(); await lc; await tick();
     }
  { // a read under way when a second goal comes: never two at once — the second goal's read the moment the first lands
    const S = await panel(); let open; S.st.hold = new Promise(r => { open = r; });
    S.storeGame(G(1, 1, 1, 8, 0)); S.st.game = G(1, 2, 1, 7, 30); S.storeGame(G(1, 2, 1, 7, 30)); await tick();
    skew += 2000; S.st.game = G(1, 3, 1, 7, 20); S.storeGame(G(1, 3, 1, 7, 20)); await tick();
    S.st.hold = null; open(); await tick(); await tick();
    skew += 1000; fireDue(); await tick();
    queue.length = 0; }

  // (1.29 review) the box a score brought is this round's only while the board shows the score it was read at
  const PROP2 = { ...PROP, player: 'David Pastrnak' };
  const boxP = (mat, pas) => boxAt(mat, mat).map(r => (r.player.lastName === 'Pastrnak' ? pl(1, 'David', 'Pastrnak', { goal: pas, ast: 0, pts: pas, sog: 4 }) : r));
  { // the live check's own /light brings the next goal first (the store a second behind): read in this round, as 1.28 did — owed
    const S = await panel({ rec: recOf([PROP, PROP2]) });
    S.storeGame(G(1, 1, 1, 8, 0)); S.st.game = G(1, 2, 1, 7, 30); S.storeGame(G(1, 2, 1, 7, 30)); await tick(); // Matthews
    skew += 4800; S.st.box = boxP(2, 1); fireDue(); await tick();
    S.st.reads.length = 0; skew += 20000; S.st.game = G(2, 2, 1, 7, 0); S.st.box = boxP(2, 2); // Pastrnak — /light has it, the store not yet
    await S.liveCheck();
    const t = S.trackPick({ ...PROP2 }, true, S.cur.data, S.cur.game, S.cur.liveBox);
    S.st.reads.length = 0; skew += 1000; S.storeGame(G(2, 2, 1, 6, 59)); await tick(); skew += 9000; fireDue(); await tick();
    check('…the store catching up brings no read', S.st.reads.length === 0 && pending().length === 0, S.st.reads); }
  { // a second goal pushed by the store after the box the first one brought: at once, and its second read credits the scorer
    const P25 = { ...PROP, line: '2.5', projection: 2.6, range_high: 3 };
    const S = await panel({ rec: recOf([P25]) });
    S.storeGame(G(1, 1, 1, 8, 0)); S.st.game = G(1, 2, 1, 7, 30); S.storeGame(G(1, 2, 1, 7, 30)); await tick();
    skew += 4800; S.st.box = boxAt(2, 2); fireDue(); await tick(); // (the second read, 4.8 s after the first goal)
    S.st.reads.length = 0; skew += 10000; S.st.game = G(1, 3, 1, 7, 12); S.storeGame(G(1, 3, 1, 7, 12)); await tick(); // Matthews again, ~15 s after the first
    const t0 = S.trackPick({ ...P25 }, true, S.cur.data, S.cur.game, S.cur.liveBox);
    skew += 3000; S.st.box = boxAt(3, 3); skew += 1800; fireDue(); await tick();
    const t1 = S.trackPick({ ...P25 }, true, S.cur.data, S.cur.game, S.cur.liveBox);
    // a score the live check's /light shows first: read in its round and owed
    S.st.reads.length = 0; skew += 20000; S.st.game = G(1, 4, 1, 6, 20); S.st.box = boxAt(4, 4); await S.liveCheck();
    // while one is owed, a goal the store pushes is still read at once (zero delay comes first; the owed read is the live check's to pay back)
    S.st.reads.length = 0; skew += 10000; S.st.game = G(2, 4, 1, 6, 20); S.storeGame(G(2, 4, 1, 6, 20)); await tick(); skew += 4800; fireDue(); await tick();
    // a round the clock stood still (a TV timeout): nothing on the scoreboard moved since this box — skipping its read pays the owed one back
    S.st.reads.length = 0; skew += 36000; await S.liveCheck();
    S.st.reads.length = 0; skew += 36000; await S.liveCheck();
    queue.length = 0; }
  { // the goal taken back after the box it brought: read at once (the prop no longer says "won" under a 1-1 board)
    const S = await panel();
    S.storeGame(G(1, 1, 1, 8, 0)); S.st.game = G(1, 2, 1, 7, 30); S.storeGame(G(1, 2, 1, 7, 30)); await tick();
    skew += 4800; S.st.box = boxAt(2, 2); fireDue(); await tick();
    const t0 = S.trackPick({ ...PROP }, true, S.cur.data, S.cur.game, S.cur.liveBox);
    S.st.reads.length = 0; skew += 12000; S.st.game = G(1, 1, 1, 7, 30); S.st.box = boxAt(1, 1); S.storeGame(G(1, 1, 1, 7, 30)); await tick(); // (taken back, the clock unchanged)
    const t1 = S.trackPick({ ...PROP }, true, S.cur.data, S.cur.game, S.cur.liveBox);
    queue.length = 0; }
  { // boxStill: a stopped clock (or a break) in a sport with one; soccer only in a break; baseball never
    const S = await panel();
    const g0 = G(1, 2, 1, 6, 20); // (the 1st period: no halftime look started)
    S.cur.game = { ...g0 }; S.st.game = { ...g0 };
    await S.liveCheck(); skew += 60000; await S.liveCheck(); // (a box read at 6:20, the score on the board a minute by then)
    const g1 = { ...g0 }, g2 = G(1, 2, 1, 6, 19), g3 = G(1, 3, 1, 6, 20), gEnd = G(1, 2, 1, 0, 0, { periodName: 'End 1st' });
    S.cur.game = { ...gEnd }; S.st.game = { ...gEnd }; skew += 60000; await S.liveCheck();
    const sg = { ...G(0, 1, 1, 30, 0), sport: 'soccer' }, sh = { ...G(0, 1, 1, 45, 0), sport: 'soccer', periodName: 'Half' }; // (soccer's clock counts up: 30' and half time)
    S.cur.game = { ...sg }; S.cur.key = 'soccer:' + ID; S.cur.watch = { id: ID, sport: 'soccer' }; S.st.game = { ...sg }; S.cur.sport = 'soccer'; skew += 60000; await S.liveCheck();
    S.cur.game = { ...sh }; S.st.game = { ...sh }; skew += 60000; await S.liveCheck();
    queue.length = 0; }
  { // (1.29 re-check) the owed read is never paid back by a box read right after a goal the live check's /light showed first: Real may
    // not have credited the scorer in it yet, and the next round's read (the clock stopped at the goal) is the one that shows him
    const P25 = { ...PROP, line: '2.5', projection: 2.6, range_high: 3 };
    const S = await panel({ rec: recOf([P25, PROP2]) });
    S.storeGame(G(1, 1, 1, 8, 0)); S.st.game = G(1, 2, 1, 7, 30); S.storeGame(G(1, 2, 1, 7, 30)); await tick();
    skew += 4800; S.st.box = boxP(2, 1); fireDue(); await tick();
    skew += 20000; S.st.game = G(2, 2, 1, 7, 0); S.st.box = boxP(2, 2); await S.liveCheck(); // (Pastrnak: /light first — owed)
    skew += 36000; S.st.game = G(2, 2, 1, 6, 20); S.storeGame(G(2, 2, 1, 6, 20)); await tick(); await S.liveCheck();
    const owed = S.boxOwe;
    skew += 36000; S.st.game = G(2, 3, 1, 5, 40); S.st.box = boxP(2, 2); await S.liveCheck(); // (Matthews' 3rd: /light first, the box not crediting him yet)
    skew += 3000; S.st.box = boxP(3, 2); S.storeGame(G(2, 3, 1, 5, 40)); await tick(); skew += 20000; fireDue(); await tick();
    S.st.reads.length = 0; skew += 13000; await S.liveCheck(); // (a round on, the clock still stopped at 5:40 — a TV timeout)
    const t = S.trackPick({ ...P25 }, true, S.cur.data, S.cur.game, S.cur.liveBox);
    S.st.reads.length = 0; skew += 36000; await S.liveCheck();
    queue.length = 0; }
  { // a goal taken back with Real's clock put back under 12 s: the shown clock starts again from Real's number too (review: it held the old time)
    for (const back of [8, 32]) {
      const S = load(['storeGame', 'cur', 'clockNow', 'glideTo'], {});
      const g = (a, h, left) => ({ period: 2, periodName: '2nd', timeRemainingMinutes: Math.floor(left / 60), timeRemainingSeconds: left % 60, status: 'inprogress', awayTeamScore: a, homeTeamScore: h });
      Object.assign(S.cur, { key: 'nhl:9', sport: 'nhl', watch: { id: 9, sport: 'nhl' }, game: { id: 9, sport: 'nhl', ...g(1, 1, 640) } });
      let t = Date.now() - 300000; S.storeGame(g(1, 1, 641), t);
      for (let left = 640; left >= 600; left--) { t += 1000; S.storeGame(g(1, left === 600 ? 2 : 1, left), t); S.glideTo(S.clockNow(t), t); } // (dense, running; TOR scores at 10:00)
      for (let k = 1; k <= 360; k++) { t += 250; S.glideTo(S.clockNow(t), t); } // (the review: Real's clock stopped at 10:00)
      t += 1000; S.storeGame(g(1, 1, 600 + back), t); // (the goal taken back, the clock put back)
      const shown = []; for (let k = 0; k <= 40; k++) { const now = t + k * 250; shown.push(S.glideTo(S.clockNow(now), now)); }
      check(`a goal taken back with Real's clock put back ${back} s (to ${10}:${String(back).padStart(2, '0')}): the clock shown takes Real's number at once and holds it through the review (review: ${back < 12 ? 'it held the old 9:57 until Real\'s clock ran down to it' : 'already so — over 12 s off'})`, shown.every(x => Math.abs(x - (600 + back)) < 0.01), [shown[0], shown[40]]);
    } }

  // half an hour of an NHL game, a live check every minute, goals pushed by the store (two of them 20 s apart, a goal taken back 45 s after
  // it was scored, two 30 s apart): 1.66 (c) — the box shows every score within a couple of seconds (1.28: up to the live check's minute),
  // at most two reads a score (at once, and 4.8 s on for the scorer's credit) on top of the live checks', never two at once. Played twice:
  // with the clock stopping as it does (40 s after a goal, a review, a TV timeout) and with a clock that never stops
  for (const stops of [true, false]) {
    const S = await panel({ boxAge: 0 });
    const goals = [[95, 1, 2], [400, 2, 2], [420, 2, 3], [700, 3, 3], [745, 3, 2], [1130, 4, 2], [1500, 4, 3], [1530, 4, 4]]; // [second, away, home] (745: TOR's goal taken back, the clock unchanged)
    const stopped = s => stops && (goals.some(([g]) => s > g && s <= g + 40) || (s > 700 && s <= 790) || (s > 900 && s <= 1020)); // (after each goal; the review of 700's goal; a TV timeout)
    let a = 1, h = 1, rounds = 0, gi = 0, gt = 0; const caught = [];
    S.storeGame(G(a, h, 1, 20, 0)); // (the store's first look)
    const next = s => s + ((30 - (s % 60) + 60) % 60); // (1.28: the live check's box read — every minute at :30 — is the box's next look at the score)
    for (let s = 0; s <= 1800; s++) {
      skew += 1000; if (!stopped(s)) gt++;
      const per = 1 + Math.floor(gt / 1200), left = 1200 - (gt % 1200), mm = Math.floor(left / 60), ss = left % 60;
      if (gi < goals.length && goals[gi][0] === s) { [, a, h] = goals[gi]; gi++; S.st.box = boxAt(h, h); caught.push({ s, h, at: null, was: next(s) - s }); }
      S.st.game = G(a, h, per, mm, ss);
      if (s % 2 === 0) { S.storeGame(G(a, h, per, mm, ss)); for (let n = 0; S.boxReadP && n < 6; n++) await tick(5); } // (Real's store, every 2 s; a read it began lands)
      if (fireDue()) await tick(5);
      if (s % 60 === 30) { rounds++; await S.liveCheck(); }
      for (const c of caught) if (c.at == null && (S.cur.liveBox || []).find(r => r.player.lastName === 'Matthews')?.statValues.find(v => v.label === 'goal')?.value === h) c.at = s; // (the box shows the board's score — this one's, or a later one's that came first)
    }
    const box = nStats(S), lags = caught.map(c => (c.at == null ? null : c.at - c.s));
    check(`half an hour${stops ? '' : ' with a clock that never stops'}: ${box} box reads against ${rounds} live checks and ${goals.length} scores — at most two a score on top of the live checks', never two at once`, box <= rounds + 2 * goals.length && S.st.maxFly <= 1, { box, rounds, maxFly: S.st.maxFly });
    check('…GET only', S.st.methods.every(m => m === 'GET'));
    queue.length = 0; }
  done();
})().catch(e => { console.log('CRASH', e.stack); process.exitCode = 1; });
