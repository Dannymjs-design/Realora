// 1.23 — "show what they have and minutes left and a live projected rate that is literally updating every ms til the end of the game".
// Each live pick's line says what it has, what it needs, the time left of its own stretch of the game and where it's projected to end;
// the clock and the projection then run on their own every frame (tickLive) — since 1.24 as Real's own clock runs: at the real second while
// Real's clock is seen running, never through a stoppage (a timeout, free throws, a review), in a break, or past what Real's updates cover.
// Never a % to hit. Fixtures are shaped like Real's NBA responses (IND @ CLE).
const { load, check, done } = require('./_script');
const { n135 } = require('./_n135'); // (1.35's colours left out — see tests/_n135.js)
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

(async () => {
  const S = load(['trackPick', 'trackHtml', 'liveOf', 'tickAt', 'clockTxt', 'clockNow', 'noteObs', 'noteClock', 'glideTo', 'periodLeft', 'headClock', 'tagBets', 'stampLive0', 'fracLeftRaw', 'cur'], { settings: { minConf: 60 } });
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
  const hP = n135(String(S.trackHtml(sia, true, rec))), tP = txtOf(hP.replace(/ <span class="dim pfm">\([^<]*\)<\/span>/g, '')); // 1.65.0: the chip of his minutes and fouls (v165a_unit) left out
  // (1.69.0 h1, DSU @ WIS: the cards' clock in Real's form — "33:42 left", never "33:42.0")
  check('a prop\'s live line: what he has, what he needs, the time left and where he\'s projected to end — then where he is likely to end (1.29) — no %', /^Live: has 14, needs 9 more · 33:42 left · on track for \d+\.\d · likely \d+–\d+$/.test(tP) && !/%/.test(hP), tP);
  check('…the clock and projection are live parts of the line (data for the ticker: seconds, have, expected more)', /<span class="lt" data-s="2022" data-h="14" data-m="[\d.]+" data-k="count" data-w="" data-t="1"><span class="lc">33:42<\/span> left · on track for <b class="lp">\d+\.\d<\/b><\/span>/.test(hP), (hP.match(/<span class="lt".{0,160}/) || [''])[0]);
  const tT = txtOf(S.trackHtml(tot, false, rec)), tS = txtOf(S.trackHtml(spr, false, rec));
  check('a total: the points so far, what it needs, the time left, the projected total (and where it is likely to end)', /^Live: 61 so far, needs 160 more · 33:42 left · on track for 2\d\d\.\d · likely 2\d\d–2\d\d$/.test(tT), tT);
  check('a spread: the picked side\'s margin, what it must do, the time left, its projected margin (and where it is likely to end, by that side)', /^Live: CLE up 5, must win by 8\+ · 33:42 left · on track for CLE by \d+\.\d · likely ((IND|CLE) by \d+|level) to CLE by \d+$/.test(tS) /* (1.69.0 (k): in words as Results writes it — "CLE by 7.9 · likely IND by 5 to CLE by 21"; the user's "Yes go with the recommendation"; it was "CLE +7.9 · likely CLE −5 to +21") */, tS);
  { // a player who can't add more says so on his line (fouled out / subbed off / hurt), and his numbers stop
    const keepBox = S.cur.liveBox; S.cur.liveBox = [pl(1, 'Pascal', 'Siakam', { min: 20, pts: 14, reb: 3, pf: 6 }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 10, reb: 7 })];
    const hf = String(S.trackHtml(sia, true, rec)); S.cur.liveBox = keepBox;
    check('a player who can\'t add more keeps the note on his line (fouled out), and his clock and projection don\'t run', /^Live: fouled out — ends with 14 → lost/.test(txtOf(hf)) && !/data-t="1"/.test(hf), txtOf(hf)); }
  { const S2 = load(['topHtml', 'cur', 'liveOf', 'trackHtml'], { settings: { minConf: 60 } }); Object.assign(S2.cur, { sport: 'nba', key: 'nba:77', liveBox: box(14), livePeriods: S.cur.livePeriods, data: rec, preds: S.cur.preds, game: Gm(28, 33, 2, 9, 42), gameAt: Date.now() });
    const top = String(S2.topHtml(rec.pred, rec)), line = ((top.match(/<div class="rk2">(Live: [\s\S]*?)<\/div><\/div><\/div>/) || [])[1] || '').replace(/<span class="lg" [\s\S]*$/, '') || undefined; // (1.29: the line, without the gauge under it)
    check('Top picks: the risk fold\'s live line is the card\'s own line — the same numbers, running with it', !!line && /<span class="lt" /.test(line) && String(S2.trackHtml(sia, true, rec)).includes(`<span class="tl">${line}</span>`) || (!!line && /<span class="lt" /.test(line) && [spr, tot].some(t => String(S2.trackHtml(t, false, rec)).includes(`<span class="tl">${line}</span>`))), line); }
  // the ticker's arithmetic: the clock down by the game seconds Real's clock has run since the render, the projection sliding with it
  const t0 = S.tickAt(2022, 14, 10, 0), t1 = S.tickAt(2022, 14, 10, 40), t2 = S.tickAt(2022, 14, 10, 5000);
  check('the clock comes down by the game seconds Real\'s clock ran, and the projection slides with it (40 s off: the expected 10 more shrinks to match)', t0.left === 2022 && t0.proj === 24 && t1.left === 1982 && Math.abs(t1.proj - (14 + 10 * 1982 / 2022)) < 1e-9, { t0, t1 });
  check('…never below zero', t2.left === 0 && t2.proj === 14, t2);
  // (1.69.0 h1, the watch of DSU @ WIS: the cards said "19:25.0 left" where the tiles said "19:25 left" — the old expectation, tenths on
  //  every card clock, was the defect; every clock is now Real's form, as the LIVE line's headClock)
  check('…the clock reads as Real shows it: minutes and seconds, tenths in the last minute', S.clockTxt(2022) === '33:42' && S.clockTxt(65.37) === '1:05' && S.clockTxt(4.99) === '0:04.9' && S.clockTxt(-3) === '0:00.0', [S.clockTxt(2022), S.clockTxt(65.37), S.clockTxt(4.99)]);
  check('…and the LIVE line\'s clock as Real shows it ("5:40", tenths in the last minute)', S.headClock(340.2) === '5:40' && S.headClock(9.37) === '0:09.3', [S.headClock(340.2), S.headClock(9.37)]);
  // Real's clock, as its own model has it: running only when two sightings show it moving as fast as the time between them
  { const keep = { game: S.cur.game, gameAt: S.cur.gameAt }, T = Date.now();
    S.cur.game = Gm(28, 33, 2, 9, 42);
    S.noteObs(Gm(28, 33, 2, 9, 42), T - 20000, 'store'); S.noteObs(Gm(28, 33, 2, 9, 30), T - 8000, 'store'); // 12 s off in 12 s: running
    S.cur.game = Gm(28, 33, 2, 9, 30);
    const c1 = S.clockNow(T), c2 = S.clockNow(T + 60000);
    check('Real\'s clock seen moving as fast as time (12 s in 12 s): it runs at the real second from the last sighting', c1 && c1.running && Math.abs(c1.left - (570 - 8)) < 0.01, c1);
    // (1.69.0 (L2) — the user, Dec 17 2026: "time just goes up and down … When an activity gets sent to real it jumps up the timer". Up to
    //  1.69 the clock eased on past Real's usual gap at the share of the time it runs, so Real's next update often put it back up; Real's
    //  own stream now waits for its next sighting there — the real second for its usual gap, then held)
    check('…Real\'s updates sparse (12 s apart — Real skips): past its usual gap the clock waits for Real — the real second for that gap (12 s), then held, never eased on (1.69.0; 1.24.2 eased on at the share)', c2 && !c2.running && !c2.dense && c2.left === 570 - 12 && c2.share > 0.3 && c2.share < 1, c2);
    S.noteObs(Gm(28, 33, 2, 9, 30), T - 2000, 'store'); // the same clock 6 s later: a stoppage (free throws, a timeout)
    const c3 = S.clockNow(T);
    check('the same clock seen twice seconds apart: stopped — the panel\'s clock stays exactly at Real\'s', c3 && !c3.running && c3.state === 'stopped' && c3.left === 570, c3);
    S.noteObs(Gm(28, 33, 2, 9, 27), T - 1000, 'store'); // 3 s off in 1 s? no — 3 s in 1 s is too fast to be real time: unknown, held
    const c4 = S.clockNow(T);
    // (1.69.0 (L2) — the user's "time just goes up and down": a move that isn't real time ran at the share up to 1.69; it now waits at
    //  Real's number until Real shows the clock moving)
    check('…a jump that isn\'t real time (part played, part stopped, or a correction): held at Real\'s number until Real shows it moving (1.69.0; 1.24.2 ran it at the share)', c4 && c4.state === 'unknown' && c4.left === 567 && !c4.running, c4);
    // dense updates (every second): silence means Real's clock has stopped — as before
    S.cur.game = Gm(28, 33, 3, 6, 0); for (let k = 0; k <= 5; k++) S.noteObs(Gm(28, 33, 3, 6, 0 + 5 - k), T - 6000 + k * 1000, 'store');
    S.cur.game = Gm(28, 33, 3, 6, 0); const d1 = S.clockNow(T), d2 = S.clockNow(T + 10000);
    check('Real sending its clock every second (dense): it runs at the real second, and stops once Real goes quiet past its usual gap (1.24.2) — 1.8 s after its last push since 1.66 (3 s before)', d1 && d1.dense && d1.running && Math.abs(d1.left - (360 - 1)) < 0.01 && d2 && !d2.running && Math.abs(d2.left - (360 - 1.8)) < 0.01, [d1, d2]);
    { const before = S.clockNow(T).left; S.noteObs(Gm(28, 33, 3, 6, 0), T + 5000, 'read'); const after = S.clockNow(T + 5000);
      check('without Real\'s live store the reads are the only source: a read that finds the clock where it was is a stoppage, as before (with the store alive a repeated read is no sighting — tests/clock.js) (1.24.2)', after && after.state === 'stopped' && after.left === 360, [before, after]); }
    { const T0 = T + 400000; S.cur.game = Gm(28, 33, 4, 8, 0);
      [[8, 40], [8, 32], [8, 24], [8, 16]].forEach(([m, sec], k) => S.noteObs(Gm(28, 33, 4, m, sec), T0 + k * 8000, 'store')); // (sparse: Real sends its running clock every 8 s)
      S.noteObs({ ...Gm(28, 33, 4, 8, 16), awayTeamScore: 29 }, T0 + 30000, 'store'); S.noteObs({ ...Gm(28, 33, 4, 8, 16), awayTeamScore: 30 }, T0 + 44000, 'store'); // (two free throws, the clock where it stopped)
      S.cur.game = Gm(30, 33, 4, 8, 16); const h = S.clockNow(T0 + 44000 + 90000);
      check('sparse updates: a stoppage Real has shown twice running is held — no creeping on through the free throws and the timeout after (1.24.2 review)', h && h.left === 496 && !h.running, h); }
    // the shown clock glides: it catches up quickly, never runs backwards, and takes a correction of more than 12 s at once
    const R = { period: 3, running: true }, g0 = S.glideTo({ ...R, left: 500 }, 1000), g1 = S.glideTo({ ...R, left: 497 }, 1100), g2 = S.glideTo({ ...R, left: 503 }, 1200), g3 = S.glideTo({ ...R, left: 497 }, 3000), g4 = S.glideTo({ ...R, left: 520 }, 3100);
    check('the shown clock glides to Real\'s: 3 s behind → catches up over a second or two (no jump), the running estimate going back → the shown clock waits, 12 s+ off → Real\'s number at once (1.24.2)', g0 === 500 && g1 < 500 && g1 > 497 && g2 === g1 && g3 >= 497 && g3 < g2 && g4 === 520, [g0, g1, g2, g3, g4]);
    { let t = 5000, x = S.glideTo({ ...R, left: 400 }, t); for (let k = 0; k < 120; k++) { t += 50; x = S.glideTo({ ...R, left: 400 - (t - 5000) / 1000 - 1.2 }, t); } // (a 1.2 s gap while the clock runs: closed within a few seconds)
      const gapRun = Math.abs(x - (400 - (t - 5000) / 1000 - 1.2));
      const x0 = x; let u = S.glideTo({ period: 3, running: false, state: 'unknown', left: x0 + 3 }, t + 50); for (let k = 0; k < 20; k++) u = S.glideTo({ period: 3, running: false, state: 'unknown', left: x0 + 3 }, t + 100 + k * 50);
      check('…but not for a sighting that doesn\'t show it stopped (a restart Real hasn\'t pushed): the shown clock waits there, no bounce up and down (1.24.2 review)', Math.abs(u - x0) < 1e-9, [u, x0]);
      let y = S.glideTo({ period: 3, running: false, state: 'stopped', left: x0 + 7 }, t + 1200); for (let k = 0; k < 60; k++) y = S.glideTo({ period: 3, running: false, state: 'stopped', left: x0 + 7 }, t + 1250 + k * 50);
      check('…a small gap closes while the clock runs (the clock never stays a second behind), and when Real\'s clock is shown stopped above the shown one (the panel ran past a stoppage) it glides back up to Real\'s number, smoothly (1.24.2 review)', gapRun < 0.05 && Math.abs(y - (x0 + 7)) < 0.01, [gapRun, y, x0 + 7]); }
    S.cur.game = Gm(50, 52, 2, 0, 0, { periodName: 'Halftime' });
    check('in a break there is no clock to run at all', S.clockNow(T) === null);
    Object.assign(S.cur, keep); }
  check('the clock runs only while a period is on: halftime, "End …", 0:00 or no clock (baseball) give it nothing to run', S.periodLeft(Gm(50, 52, 2, 0, 0, { periodName: 'Halftime' }), 'nba') === null && S.periodLeft(Gm(50, 52, 2, 0, 0, { periodName: 'End 2nd' }), 'nba') === null
    && S.periodLeft(Gm(50, 52, 3, 7, 30), 'nba') === 450 && S.periodLeft(Gm(50, 52, 3, 0, 9, { clockDecimal: '9.3' }), 'nba') === 9.3 && S.periodLeft(Gm(50, 52, 2, 0, 0, { periodName: 'Half' }), 'nba') === null && S.periodLeft({ ...Gm(1, 0, 2, 67, 0), sport: 'soccer' }, 'soccer') === 23 * 60 && S.periodLeft({ status: 'inprogress', period: 5, awayTeamScore: 2, homeTeamScore: 1 }, 'mlb') === null);
  { // baseball: no clock — innings left, and nothing ticks
    const mrec = { sport: 'mlb', label: 'NYY @ BOS', names: { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] }, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 4.2, home: 4.8 }, team_picks: [{ market: 'Total Runs', pick: 'Over 8.5', confidence: 60, team: 'game', counts: 'score' }], player_props: [] } };
    const keep = { ...S.cur }; Object.assign(S.cur, { sport: 'mlb', key: 'mlb:9', game: { id: 9, sport: 'mlb', status: 'inprogress', period: 6, periodName: 'Top 6th', awayTeamScore: 2, homeTeamScore: 3, awayTeamId: 1, homeTeamId: 2 }, data: mrec, preds: { pre: mrec, live: null, half: null, live2: null }, liveBox: null });
    const hb = String(S.trackHtml(mrec.pred.team_picks[0], false, mrec));
    check('baseball: the runs so far, what it needs, innings left and the projected total (and where it is likely to end, at the read) — nothing ticks without a clock', /^Live: 5 so far, needs 4 more · ~\d(\.5)? innings left · on track for \d+\.\d · likely \d+–\d+$/.test(txtOf(hb)) && !/class="lt"|data-t="1"/.test(hb), txtOf(hb));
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
