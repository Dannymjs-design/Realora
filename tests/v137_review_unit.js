// 1.37 — the review's findings (four lenses, every finding checked by a skeptic), one check each, each failing on the build before it:
// 📈's "next one" in learning mode, the chat's placeholders, a prop whose player Real lists out, a baseball pitcher's runs allowed, the players
// brought to the number they were held against, Real's all-zero box in REFEREE & LATE CARDS, and timelines built from period scores in EARLY
// GOALS and BLOWOUTS & DROUGHTS. Made-up data shaped like Real's; plain Node, the real script through tests/_script.js.
// (learning mode's day is this computer's: the test runs at local noon — a time zone picked from the clock — so every game below is today)
{ const h = new Date().getUTCHours(), off = 12 - h; process.env.TZ = off === 0 ? 'Etc/GMT' : `Etc/GMT${off > 0 ? '-' : '+'}${Math.abs(off)}`; }
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const XHR = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } };
const quick = (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)));
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

(async () => {
  // ---- 1. 📈's line in learning mode once the day's mark has passed
  {
    const now = Date.now(), at = m => Math.round((now + m * 60000) / 60000) * 60000;
    const mk = (id, start, o = {}) => ({ id, sport: 'nba', season: 2027, status: 'scheduled', dateTime: new Date(start).toISOString(),
      awayTeamId: id * 2, homeTeamId: id * 2 + 1, awayTeam: { id: id * 2, key: 'A' + id, name: 'Away' + id }, homeTeam: { id: id * 2 + 1, key: 'H' + id, name: 'Home' + id }, period: 0, periodName: null,
      awayTeamScore: 0, homeTeamScore: 0, isClosed: false, ...o });
    const over = (id, start) => mk(id, start, { status: 'closed', isClosed: true, period: 4, periodName: 'Final' });
    const tab = async (games, taken) => {
      const st = { settings: { minConf: 60, learn: true, learnAuto: true, learnPerDay: 3, auto: true, apiKey: 'sk-ant-test', dailyBudget: 50, model: 'claude-sonnet-5-5' }, 'learn:nba': { games: 5, calibV: 2 } };
      if (taken != null) st.bgLearn = { day: new Date().toLocaleDateString('en-CA'), n: taken, t: taken, total: taken };
      const f = async url => { const p = new URL(url).pathname; const body = /^\/home\/nba\/day\/next$/.test(p) ? { content: { games } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
      const S = load(['bgNextLearn', '~bgLearnPlan', 'wrappedFetch', 'learnModeHtml', 'settings'], st, { fetch: f, win: XHR, setTimeout: quick });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      return S;
    };
    const S1 = await tab([over(1, at(-400)), over(2, at(-300)), over(3, at(-200)), mk(4, at(300)), mk(5, at(330))], 1);
    const j1 = await S1.bgNextLearn(), t1 = strip(S1.learnModeHtml());
    check('learning mode, the mark passed and the next game ~5 h away: no read now, and 📈 names when the next one can come — never "due now"', j1 === null && !/due now/.test(t1) && /the next one from about \d/.test(t1), t1);
    const S2 = await tab([over(1, at(-400)), over(2, at(-300)), over(3, at(-200))], 0);
    const j2 = await S2.bgNextLearn(), t2 = strip(S2.learnModeHtml());
    check('…every game of the day over: "none left to read today", never "due now" until midnight', j2 === null && /none left to read today/.test(t2) && !/due now/.test(t2), t2);
    const S3 = await tab([over(1, at(-400)), over(2, at(-300)), mk(3, at(40)), mk(4, at(300))], 0);
    const j3 = await S3.bgNextLearn(), t3 = strip(S3.learnModeHtml());
    check('…a game in the window past the mark: read now, and 📈 says "due now"', !!j3 && /due now/.test(t3), { j3, t3 });
  }

  // ---- 2. the chat: a placeholder after the kind is no sighting
  {
    const S = load(['noteChat', 'chatLine'], {});
    const L = {};
    for (const c of ['OTHER: none', 'INJURY: N/A', 'OTHER: —', 'OTHER: none.', 'OTHER: nothing', 'OTHER: the chat said nothing about this', 'FOUL TROUBLE: no mention', 'None', '']) S.noteChat(L, { pick: 'x', chat: c }, true);
    check('noteChat: "OTHER: none", "INJURY: N/A", "OTHER: —", "OTHER: nothing", "the chat said nothing…" are misses reviewed with the chat, none a sighting', L.chat.misses === 9 && L.chat.saw === 0 && !Object.keys(L.chat.kinds).length && S.chatLine(L) === null, L.chat);
    S.noteChat(L, { pick: 'IND Over 112.5', chat: 'INJURY: Haliburton went to the locker room in the 2nd' }, true);
    check('…a real sighting still counts, kind and words kept', L.chat.saw === 1 && L.chat.kinds.INJURY?.n === 1 && /locker room/.test(L.chat.kinds.INJURY.last), L.chat);
  }

  // ---- 3. a prop whose player Real lists out: he adds nothing more, whatever the stat
  {
    const S = load(['outProps', 'cur'], { settings: { minConf: 60 } });
    const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
    const game = { id: 9, sport: 'nba', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 72, awayTeamId: 1, homeTeamId: 2 };
    const stats = { playerBoxScores: [pl(1, 'Alex', 'Cisse', { min: 20, pts: 13, pf: 2 }), pl(1, 'Pascal', 'Siakam', { min: 26, pts: 15, pf: 6 }), pl(1, 'C', 'D', { min: 1 }), pl(2, 'E', 'F', { min: 1 })],
      gameBoxScore: { teamBoxScores: [], periods: [] }, stats: { injuries: [{ player: { firstName: 'Alex', lastName: 'Cisse' }, status: 'Out', boxScoreLabel: 'Ankle — out' }] } };
    const rec = { sport: 'nba', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, live: { away: 70, home: 72, period: '3rd', pnum: 3, clock: '6:00' }, frac: 0.375, fracRaw: 0.375, pred: { projected_points: { away: 110, home: 114 } } };
    const lend = fn => { const k = { liveBox: S.cur.liveBox, liveTeamBox: S.cur.liveTeamBox, liveInjuries: S.cur.liveInjuries }; Object.assign(S.cur, { liveBox: stats.playerBoxScores, livePeriods: [], liveTeamBox: [], liveInjuries: stats.stats.injuries, preds: {} }); try { return fn(); } finally { Object.assign(S.cur, k); } };
    const props = [
      { player: 'Alex Cisse', team: 'IND', market: 'Points', line: '13.5', pick: 'under', confidence: 95, projection: 15, range_low: 6, range_high: 22, at0: 13 },
      { player: 'Alex Cisse', team: 'IND', market: 'Points', line: '15.5', pick: 'over', confidence: 3, projection: 12, range_low: 6, range_high: 22, at0: 12 },
      { player: 'Alex Cisse', team: 'IND', market: 'Points', line: '18.5', pick: 'under', confidence: 70, projection: 17, range_low: 10, range_high: 24, at0: 13, alt_line: 'Under 22.5', alt_confidence: 80 },
      { player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '15.5', pick: 'under', confidence: 95, projection: 15, range_low: 6, range_high: 22, at0: 15 },
    ];
    S.outProps({ player_props: props }, 'nba', rec, game, stats, lend);
    check('outProps: A. Cisse listed out on 13 points — Under 13.5 stays won-in-all-but-name (98, never 53), Over 15.5 lost-in-all-but-name (2, never 34)', props[0].confidence === 98 && props[1].confidence === 2, props.map(t => t.confidence));
    check('…its safer line too (Under 22.5 → 98), and the fouled-out Siakam as before', props[2].confidence === 98 && props[2].alt_confidence === 98 && props[3].confidence === 98, props.map(t => [t.confidence, t.alt_confidence]));
  }

  // ---- 4–5. the listed players' runs and goals against their side
  {
    const S = load(['fitPlayers', 'tableCheck'], {});
    const names = { a: ['NYY', 'Yankees', 'New York Yankees'], h: ['BOS', 'Red Sox', 'Boston Red Sox'] };
    const bat = (n, t, r) => ({ player: n, team: t, stats: [{ stat: 'AB', value: 3.8 }, { stat: 'R', value: r, low: 0, high: 2 }, { stat: 'H', value: 1 }, { stat: 'RBI', value: 0.5 }] });
    const rd = { projected_points: { away: 4.5, home: 4.2 }, player_projections: [
      ...Array.from({ length: 9 }, (_, i) => bat('NYY Bat' + i, 'NYY', 0.5)),
      { player: 'Gerrit Cole', team: 'NYY', stats: [{ stat: 'IP', value: 6 }, { stat: 'H', value: 5.2 }, { stat: 'R', value: 2.6, low: 1, high: 5 }, { stat: 'ER', value: 2.4 }, { stat: 'K', value: 7.6 }] },
      ...Array.from({ length: 9 }, (_, i) => bat('BOS Bat' + i, 'BOS', 0.47)),
      { player: 'Brayan Bello', team: 'BOS', stats: [{ stat: 'IP', value: 5.5 }, { stat: 'R', value: 2.9, low: 1, high: 5 }, { stat: 'ER', value: 2.6 }] },
    ] };
    const tc = S.tableCheck(JSON.parse(JSON.stringify(rd)), { sport: 'mlb', names }), r2 = JSON.parse(JSON.stringify(rd)), fx = S.fitPlayers(r2, { sport: 'mlb', names });
    const R = n => r2.player_projections.find(p => p.player === n).stats.find(s => s.stat === 'R').value;
    check('MLB: a pitcher\'s R (runs he allows) is never his team\'s runs — nine NYY batters at 0.5 (4.5) beside Cole\'s 2.6 allowed: nothing flagged, nothing cut', !tc.length && !fx.length && R('NYY Bat0') === 0.5 && R('Gerrit Cole') === 2.6 && R('Brayan Bello') === 2.9, { tc, fx });
    const tooMany = JSON.parse(JSON.stringify(rd)); tooMany.player_projections.forEach(p => { if (/NYY Bat/.test(p.player)) p.stats.find(s => s.stat === 'R').value = 0.7; });
    const fx2 = S.fitPlayers(tooMany, { sport: 'mlb', names });
    check('…batters adding up to more than their side are still brought to it (6.3 → 4.5), the pitcher\'s runs allowed untouched', fx2.length === 1 && fx2[0].side === 'a' && Math.abs(fx2[0].to - 4.5) < 0.05 && tooMany.player_projections.find(p => p.player === 'Gerrit Cole').stats.find(s => s.stat === 'R').value === 2.6, fx2);
    const sn = { a: ['TFC', 'Toronto'], h: ['PSG', 'Paris'] };
    const soc = v3 => ({ projected_points: { away: 0.7, home: 2.4 }, claude_points: { away: 0.95, home: 2.2 }, player_projections: v3.map((v, i) => ({ player: 'P' + i + ' X', team: 'TFC', stats: [{ stat: 'Goals', value: v }] })) });
    const s1 = soc([0.5, 0.36, 0.25]), f1 = S.fitPlayers(s1, { sport: 'soccer', names: sn }), sum1 = s1.player_projections.reduce((t, p) => t + p.stats[0].value, 0);
    check('soccer: players a little over Claude\'s own 0.95 (1.11) are brought to it — the number they were held against — never cut to the blend\'s 0.7', f1.length === 1 && Math.abs(sum1 - 0.95) < 0.02 && s1.player_projections[0].stats[0].value > 0.4, { f1, v: s1.player_projections.map(p => p.stats[0].value) });
  }

  // ---- 6–8. the readings: Real's all-zero box and timelines built from period scores
  {
    const S = load(['askedReadings', 'periodSummary', 'goalsOf'], {});
    const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
    const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
    const metaRow = (id, t, home, us, them, ago, sport) => ({ id, sport, season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : 900 + id, awayTeamId: home ? 900 + id : t,
      homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[t] : { id: 900 + id, key: 'O' + id }, awayTeam: home ? { id: 900 + id, key: 'O' + id } : T[t] });
    const mkD = (sport, o = {}) => { const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
      const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: o.periodName ?? '',
        timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
      return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {} },
        teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] }; };
    const asked = d => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools: {} }); return L.join('\n'); };

    { // REFEREE & LATE CARDS
      const ZERO = { pos: 0, pass: 0, cor: 0, chance: 0, sot: 0, yellow: 0, red: 0, xG: 0 }, deep = {}, metas = [];
      for (let i = 0; i < 8; i++) {
        const id = 700 + i, opp = 900 + id, z = i >= 4, box = z ? ZERO : { pos: 50, pass: 400, cor: 5, chance: 10, sot: 4, yellow: 2, red: 0 };
        metas.push(metaRow(id, A, false, 1, 0, i + 1, 'soccer'));
        deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv(box) }, { teamId: opp, statValues: sv(box) }] }, playerBoxScores: [], metadata: { details: [{ label: 'Main Official - Anthony Taylor' }] } };
      }
      const stats = { metadata: { details: [{ label: 'Main Official - Anthony Taylor' }] }, playerBoxScores: [], gameBoxScore: { teamBoxScores: [], periods: [] } };
      const t = sec(asked(mkD('soccer', { deep, metas, stats })), 'REFEREE & LATE CARDS');
      check('REFEREE & LATE CARDS: Real\'s all-zero boxes are no 0-card matches — 4 of 4 at 4.0 cards a match, never 8 at 2.0', /4 of the two sides' last 4 matches on file: 4\.0 cards a match \(4, 4, 4, 4\), against 4\.0 in all 4/.test(t) && !/\b0, 0\b/.test(t), t.slice(-300));
    }
    { // EARLY GOALS: from the halves' scores only
      const sums = {}, ids = [];
      for (let i = 0; i < 8; i++) {
        const id = 700 + i, gm = { id, awayTeamId: A, homeTeamId: 900 + id, dateTime: days(i + 1), status: 'final', isClosed: true, awayTeamScore: 1, homeTeamScore: 2, period: 2 };
        sums[id] = S.periodSummary({ gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 1, homeTeamScore: 2 }, { label: '2nd', awayTeamScore: 0, homeTeamScore: 0 }] } }, gm, 'soccer'); ids.push(String(id));
      }
      const t = asked(mkD('soccer', { flow: { sched: {}, perTeam: { [A]: ids, [H]: [] }, sums } }));
      check('EARLY GOALS: timelines built from the halves\' scores (no goal minutes) give no "scored / conceded in the first 15\'" — nothing invented', !sec(t, 'EARLY GOALS') && sums[700].coarse === true, sec(t, 'EARLY GOALS').slice(0, 300));
    }
    { // BLOWOUTS & DROUGHTS: from period scores only, and tonight's from period scores
      const sport = 'ncaaw', sums = {}, per = { [A]: [], [H]: [] };
      for (let i = 1; i <= 8; i++) {
        const qs = [[31, 9], [15, 15], [15, 15], [15, 15]], fin = qs.reduce((a, q) => [a[0] + q[0], a[1] + q[1]], [0, 0]);
        const gm = { id: 100 + i, status: 'final', isClosed: true, awayTeamId: A, homeTeamId: 900 + i, dateTime: days(i), awayTeamScore: fin[0], homeTeamScore: fin[1], period: 4 };
        sums[100 + i] = S.periodSummary({ gameBoxScore: { periods: qs.map((q, k) => ({ label: ['1st', '2nd', '3rd', '4th'][k], awayTeamScore: q[0], homeTeamScore: q[1] })) } }, gm, sport); per[A].push(String(100 + i));
      }
      const pre = sec(asked(mkD(sport, { flow: { sched: {}, perTeam: per, sums } })), 'BLOWOUTS & DROUGHTS');
      check('BLOWOUTS & DROUGHTS: period-score timelines give no dry spells or runs (they spread each quarter evenly)', !/dry spells|10\+ run of its own/.test(pre), pre.slice(0, 300));
      const g = { id: 1, status: 'inprogress', awayTeamId: A, homeTeamId: H, period: 2, timeRemainingMinutes: 8, timeRemainingSeconds: 0, awayTeamScore: 35, homeTeamScore: 9 };
      const now = S.periodSummary({ gameBoxScore: { periods: [{ label: '1st', awayTeamScore: 31, homeTeamScore: 7 }, { label: '2nd', awayTeamScore: 4, homeTeamScore: 2 }] } }, g, sport);
      const live = sec(asked(mkD(sport, { live: true, period: 2, periodName: '2nd', trm: 8, score: [35, 9], flow: { sched: {}, perTeam: per, sums, now } })), 'BLOWOUTS & DROUGHTS');
      check('…live, tonight\'s timeline from period scores (Real\'s momentum read failed): no "has just had a 10+ run" in fractional points', now.coarse === true && !/has just had a 10\+ run/.test(live) && !/\d\.\d+-\d/.test(live), live.slice(-300));
    }
  }
  done();
})();
