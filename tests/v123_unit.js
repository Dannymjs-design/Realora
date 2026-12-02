// 1.23 — "show what they have and minutes left and a live projected rate that is literally updating every ms til the end of the game".
// Each live pick's line says what it has, what it needs, the time left of its own stretch of the game and where it's projected to end;
// the clock and the projection then run on their own every frame (tickLive) from Real's last read — the clock at the game's own pace,
// learnt from Real's clock between reads, stopping at the end of a period and in breaks — until the next read sets them to Real's numbers.
// Never a % to hit. Fixtures are shaped like Real's NBA responses (IND @ CLE).
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

(async () => {
  const S = load(['trackPick', 'trackHtml', 'liveOf', 'tickAt', 'clockTxt', 'clockPace', 'noteClock', 'periodLeft', 'tagBets', 'stampLive0', 'fracLeftRaw', 'cur'], { settings: { minConf: 60 } });
  const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const Gm = (a, h, per, min, sec, more = {}) => ({ id: 77, sport: 'nba', status: 'inprogress', period: per, periodName: ['', '1st', '2nd', '3rd', '4th'][per], timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, ...more });
  const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
  const box = pts => [pl(1, 'Pascal', 'Siakam', { min: 20, pts, reb: 3, '3fg': '2/4' }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 })];
  const S0 = Gm(22, 33, 2, 10, 32);
  const rec = { at: Date.now(), kind: 'live', sport: 'nba', names, label: 'IND @ CLE', frac: +S.fracLeftRaw(S0, 'nba').toFixed(3), fracRaw: +S.fracLeftRaw(S0, 'nba').toFixed(4), live: { away: 22, home: 33, period: '2nd', pnum: 2 },
    pred: { projected_points: { away: 104, home: 118 }, team_picks: [{ market: 'Spread', pick: 'CLE -7.5', confidence: 66, team: 'CLE', counts: 'score', reason: 'r' }, { market: 'Total Points', pick: 'Over 220.5', confidence: 62, team: 'game', counts: 'score', reason: 'r' }],
      player_props: [{ player: 'Pascal Siakam', market: 'Points', line: '22.5', pick: 'over', projection: 24, confidence: 64, range_low: 16, range_high: 32, reason: 'r', at0: 11 }] } };
  Object.assign(S.cur, { sport: 'nba', key: 'nba:77', liveBox: box(11), livePeriods: [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }], data: rec, preds: { pre: null, live: rec, half: null, live2: null } });
  S.tagBets(rec.pred, names, 'nba'); S.stampLive0(rec.pred, rec, S0, box(11));
  // a minute later: 28-33, Siakam on 14, 9:42 left in the 2nd
  S.cur.game = Gm(28, 33, 2, 9, 42); S.cur.gameAt = Date.now(); S.cur.liveBox = box(14);
  const [spr, tot] = rec.pred.team_picks, sia = rec.pred.player_props[0];
  const stP = S.trackPick(sia, true, rec, S.cur.game, S.cur.liveBox), n = stP && stP.nums;
  check('the tracker hands back its numbers: what the pick has, what\'s expected to come, the seconds left', !!n && n.kind === 'count' && n.have === 14 && n.more > 0 && n.secs === (9 * 60 + 42) + 24 * 60 && n.haveTxt === 'has 14' && n.needTxt === 'needs 9 more', n && { have: n.have, more: +n.more.toFixed(2), secs: n.secs, haveTxt: n.haveTxt, needTxt: n.needTxt });
  const hP = String(S.trackHtml(sia, true, rec)), tP = txtOf(hP);
  check('a prop\'s live line: what he has, what he needs, the time left and where he\'s projected to end — no %', /^Live: has 14, needs 9 more · 33:42\.0 left · projected \d+\.\d{3}$/.test(tP) && !/%/.test(tP), tP);
  check('…the clock and projection are live parts of the line (data for the ticker: seconds, have, expected more)', /<span class="lt" data-s="2022" data-h="14" data-m="[\d.]+" data-k="count" data-w="" data-t="1"><span class="lc">33:42\.0<\/span> left · projected <b class="lp">\d+\.\d{3}<\/b><\/span>/.test(hP), (hP.match(/<span class="lt".{0,160}/) || [''])[0]);
  const tT = txtOf(S.trackHtml(tot, false, rec)), tS = txtOf(S.trackHtml(spr, false, rec));
  check('a total: the points so far, what it needs, the time left, the projected total', /^Live: 61 so far, needs 160 more · 33:42\.0 left · projected 2\d\d\.\d{3}$/.test(tT), tT);
  check('a spread: the picked side\'s margin, what it must do, the time left, its projected margin', /^Live: CLE up 5, must win by 8\+ · 33:42\.0 left · projected CLE \+\d+\.\d{3}$/.test(tS), tS);
  { // a player who can't add more says so on his line (fouled out / subbed off / hurt), and his numbers stop
    const keepBox = S.cur.liveBox; S.cur.liveBox = [pl(1, 'Pascal', 'Siakam', { min: 20, pts: 14, reb: 3, pf: 6 }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 })];
    const hf = String(S.trackHtml(sia, true, rec)); S.cur.liveBox = keepBox;
    check('a player who can\'t add more keeps the note on his line (fouled out), and his clock and projection don\'t run', /^Live: has 14, needs 9 more · fouled out/.test(txtOf(hf)) && /data-t="0"/.test(hf), txtOf(hf)); }
  { const S2 = load(['topHtml', 'cur', 'liveOf', 'trackHtml'], { settings: { minConf: 60 } }); Object.assign(S2.cur, { sport: 'nba', key: 'nba:77', liveBox: box(14), livePeriods: S.cur.livePeriods, data: rec, preds: S.cur.preds, game: Gm(28, 33, 2, 9, 42), gameAt: Date.now() });
    const top = String(S2.topHtml(rec.pred, rec)), line = (top.match(/<div class="rk2">(Live: [\s\S]*?)<\/div><\/div><span class="rk">/) || [])[1];
    check('Top picks: the hover box\'s live line is the card\'s own line — the same numbers, running with it', !!line && /<span class="lt" /.test(line) && String(S2.trackHtml(sia, true, rec)).includes(`<span class="tl">${line}</span>`) || (!!line && /<span class="lt" /.test(line) && [spr, tot].some(t => String(S2.trackHtml(t, false, rec)).includes(`<span class="tl">${line}</span>`))), line); }
  // the ticker's arithmetic
  const t0 = S.tickAt(2022, 14, 10, 0, 0.4, 582), t1 = S.tickAt(2022, 14, 10, 100, 0.4, 582), t2 = S.tickAt(2022, 14, 10, 5000, 0.4, 582), t3 = S.tickAt(2022, 14, 10, 100, 0, 582);
  check('between reads the clock runs at the game\'s pace and the projection slides with it (100 s at 0.4 → 40 s off the clock, the expected 10 more shrinks to match)', t0.left === 2022 && t0.proj === 24 && t1.left === 1982 && Math.abs(t1.proj - (14 + 10 * 1982 / 2022)) < 1e-9, { t0, t1 });
  check('…never past the end of the period being played (the break isn\'t played), and frozen when the clock isn\'t running', t2.left === 2022 - 582 && t3.left === 2022 && t3.proj === 24, { t2, t3 });
  check('…the clock reads minutes, seconds and tenths', S.clockTxt(2022) === '33:42.0' && S.clockTxt(65.37) === '1:05.3' && S.clockTxt(4.99) === '0:04.9' && S.clockTxt(-3) === '0:00.0', [S.clockTxt(2022), S.clockTxt(65.37), S.clockTxt(4.99)]);
  // the pace: the sport's usual, then this game's own from Real's clock between reads
  check('the pace starts at the sport\'s usual (basketball ~0.38 game seconds a second, soccer 1)', Math.abs(S.clockPace('nba') - 0.38) < 1e-9 && S.clockPace('soccer') === 1);
  const at0 = Date.now() - 120000;
  S.cur.game = Gm(28, 33, 2, 9, 42); S.cur.gameAt = at0; S.noteClock();
  S.cur.game = Gm(30, 35, 2, 8, 42); S.cur.gameAt = at0 + 60000; S.noteClock(); // 60 s off the clock in 60 s: the clock ran all minute
  check('…and learns this game\'s own pace from Real\'s clock between reads (a minute that ran 60 s moves it up)', S.clockPace('nba') > 0.6, +S.clockPace('nba').toFixed(3));
  S.cur.game = Gm(30, 35, 2, 8, 42); S.cur.gameAt = at0 + 120000; S.noteClock(); // a timeout: the clock didn't move
  check('…a stopped clock (a timeout between reads) brings it down', S.clockPace('nba') < 0.6, +S.clockPace('nba').toFixed(3));
  check('the clock runs only while a period is on: halftime, "End …", 0:00 or no clock (baseball) give it nothing to run', S.periodLeft(Gm(50, 52, 2, 0, 0, { periodName: 'Halftime' }), 'nba') === null && S.periodLeft(Gm(50, 52, 2, 0, 0, { periodName: 'End 2nd' }), 'nba') === null
    && S.periodLeft(Gm(50, 52, 3, 7, 30), 'nba') === 450 && S.periodLeft({ ...Gm(1, 0, 2, 67, 0), sport: 'soccer' }, 'soccer') === 23 * 60 && S.periodLeft({ status: 'inprogress', period: 5, awayTeamScore: 2, homeTeamScore: 1 }, 'mlb') === null);
  { // baseball: no clock — innings left, and nothing ticks
    const mrec = { sport: 'mlb', label: 'NYY @ BOS', names: { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 4.2, home: 4.8 }, team_picks: [{ market: 'Total Runs', pick: 'Over 8.5', confidence: 60, team: 'game', counts: 'score' }], player_props: [] } };
    const keep = { ...S.cur }; Object.assign(S.cur, { sport: 'mlb', key: 'mlb:9', game: { id: 9, sport: 'mlb', status: 'inprogress', period: 6, periodName: 'Top 6th', awayTeamScore: 2, homeTeamScore: 3, awayTeamId: 1, homeTeamId: 2 }, data: mrec, preds: { pre: mrec, live: null, half: null, live2: null }, liveBox: null });
    const hb = String(S.trackHtml(mrec.pred.team_picks[0], false, mrec));
    check('baseball: the runs so far, what it needs, innings left and the projected total — nothing ticks without a clock', /^Live: 5 so far, needs 4 more · ~\d(\.5)? innings left · projected \d+\.\d{3}$/.test(txtOf(hb)) && !/class="lt"/.test(hb), txtOf(hb));
    Object.assign(S.cur, keep); }
  { // settled: how it finished, no clock
    S.cur.game = { ...Gm(104, 118, 4, 0, 0), status: 'closed', isClosed: true, periodName: 'Final' };
    const hf = txtOf(S.trackHtml(spr, false, rec));
    check('settled: the final line, no clock or projection', /^Final: finished up 14 → won$/.test(hf), hf); }
  { // 1.23.1 — the problem report keeps what's worth looking into: a sign-in that simply expired (about five minutes old) or a tab Chrome put to
    // sleep in the background are expected, not problems
    const mk = (hidden) => load(['realGetRaw', 'wrappedFetch', 'diag', 'hiddenSince'], { settings: { minConf: 60 } }, { doc: { hidden }, fetch: async url => ({ status: 401, ok: false, headers: { get: k => (k === 'content-type' ? 'application/json' : null) }, json: async () => ({}) }),
      setTimeout: (fn, ms) => (ms === 25000 ? 0 : setTimeout(fn, Math.min(ms, 3))), win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } } });
    const kinds = R => Object.values(R.diag.items || {}).map(x => `${x.kind} ${x.detail}`);
    const R = mk(false), realNow = Date.now;
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    Date.now = () => realNow() + 300000; // the sign-in is five minutes old now
    await R.realGetRaw('/games/77/sport/nba/light').catch(() => null);
    Date.now = realNow;
    check('an expired sign-in (five minutes old) refused by Real isn\'t a problem to report', !kinds(R).some(k => /^Real refused a read/.test(k)), kinds(R));
    const R2 = mk(false);
    await R2.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    await R2.realGetRaw('/games/77/sport/nba/light').catch(() => null);
    check('…a young one refused is (Real refusing a read it should allow is worth looking into)', kinds(R2).some(k => /^Real refused a read 401 .* · the sign-in was \d+ s old/.test(k)), kinds(R2));
    check('…and a lapse while the tab is in the background (asleep, as Chrome does) isn\'t either: the tab knows it was hidden', mk(true).hiddenSince(Date.now()) === true && mk(false).hiddenSince(Date.now() - 1000) === false);
    check('the "Grading paused" note says reviews start again by themselves once a call with the key goes through', /reviews start again by themselves as soon as a call with the key goes through/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8'))); }
  done();
})().catch(e => { console.log('WRONG crashed: ' + (e && e.stack || e)); process.exitCode = 1; });
