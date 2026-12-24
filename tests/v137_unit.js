// 1.37 — the learner and the report: learning mode spread over the day's games (ask 7); the "while you're away" record (ask 1); the game's
// chat read by the review of a finished game, its sightings counted for the next readings (ask 5); the report's fixes (ask 19 — the soccer
// columns told to the review, Real's box settling what the review left void, a prop whose player is out priced from there, the listed
// players brought down to their side); and the readings the misses asked for that nothing built yet (BLOWOUTS & DROUGHTS; POSSESSION &
// PASSES, EARLY GOALS, CORNERS & SHOTS, REFEREE & LATE CARDS). The data is made up but shaped like Real's. Plain Node, the real script
// through tests/_script.js.
// (learning mode's day is this computer's: the test runs at local noon — a time zone picked from the clock — so every game below is today)
{ const h = new Date().getUTCHours(), off = 12 - h; process.env.TZ = off === 0 ? 'Etc/GMT' : `Etc/GMT${off > 0 ? '-' : '+'}${Math.abs(off)}`; }
const { load, check, done } = require('./_script');
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const sec = (txt, name) => { const i = txt.indexOf('\n# ' + name); if (i < 0) return ''; const j = txt.indexOf('\n# ', i + 3); return txt.slice(i, j < 0 ? undefined : j); };
const clean = txt => !/NaN|Infinity|undefined|\[object/.test(txt);
const XHR = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } };
const quick = (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)));
const ODDS = /spread|overunder|moneyline|odds|line$|price/i, oddsRead = new Set();
const watch = o => new Proxy(o, { get(t, k) { if (typeof k === 'string' && ODDS.test(k)) oddsRead.add(k); return t[k]; } });

(async () => {
  // ===================================================================== ask 7: learning mode across the day
  {
    const S = load(['learnTarget', 'LEARN_SLACK'], {});
    const s8 = [8, 3, 1, 6, 2, 7, 5, 4].map(x => x * 1000);
    check('learnTarget: read k of per waits for the game at the (k + ½)/per point of the day\'s starts (sorted) — 3 a day over 8 games: the 2nd, the 5th, the 7th',
      S.learnTarget(s8, 0, 3) === 2000 && S.learnTarget(s8, 1, 3) === 5000 && S.learnTarget(s8, 2, 3) === 7000, [0, 1, 2].map(k => S.learnTarget(s8, k, 3)));
    check('…nothing to wait for without a day list, or with no reads a day', S.learnTarget([], 0, 3) === null && S.learnTarget(s8, 0, 0) === null && S.learnTarget([NaN, 0], 0, 3) === null);
    check('…one a day: the middle of the day\'s games', S.learnTarget(s8, 0, 1) === 5000);

    const now = Date.now(), at = m => Math.round((now + m * 60000) / 60000) * 60000;
    const mk0 = (id, start, o = {}) => ({ id, sport: 'nba', season: 2027, status: 'scheduled', day: new Date(start - 5 * 3600e3).toISOString().slice(0, 10), dateTime: new Date(start).toISOString(),
      awayTeamId: id * 2, homeTeamId: id * 2 + 1, awayTeam: { id: id * 2, key: 'A' + id, name: 'Away' + id }, homeTeam: { id: id * 2 + 1, key: 'H' + id, name: 'Home' + id }, period: 0, periodName: null,
      awayTeamScore: 0, homeTeamScore: 0, isClosed: false, pointSpread: '-4.5', overUnder: '221.5', homeMoneyline: -180, awayMoneyline: 150, ...o });
    const mk = (id, start) => watch(mk0(id, start)), over = (id, start) => watch(mk0(id, start, { status: 'closed', isClosed: true, period: 4, periodName: 'Final' }));
    const tab = async (games, bgLearn) => {
      const st = { settings: { minConf: 60, learn: true, learnAuto: true, learnPerDay: 3, auto: true, apiKey: 'sk-ant-test', dailyBudget: 50, model: 'claude-sonnet-5-5' }, 'learn:nba': { games: 5, calibV: 2 } };
      if (bgLearn != null) st.bgLearn = { day: new Date().toLocaleDateString('en-CA'), n: bgLearn, t: bgLearn, total: bgLearn, sp: { nba: bgLearn } }; // (1.49: counted by sport too)
      const fetched = [], methods = new Set();
      const f = async (url, init = {}) => { const p = new URL(url).pathname; fetched.push(p); methods.add(init.method || 'GET'); const body = /^\/home\/nba\/day\/next$/.test(p) ? { content: { games } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
      const S = load(['bgNextLearn', '~bgLearnPlan', 'wrappedFetch', 'learnModeHtml', 'settings'], st, { fetch: f, win: XHR, setTimeout: quick });
      await S.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      fetched.length = 0; methods.clear();
      return { S, st, fetched, methods };
    };
    // today: two games already played, two starting in 30 and 60 minutes, four later in the day
    oddsRead.clear();
    const day = [over(1, at(-300)), over(2, at(-180)), mk(3, at(30)), mk(4, at(60)), mk(5, at(180)), mk(6, at(240)), mk(7, at(300)), mk(8, at(360))];
    const T0 = await tab(day);
    const j0 = await T0.S.bgNextLearn();
    check('learning mode, the day\'s first read: its mark is the 2nd of the day\'s 8 starts (already past) — the game 30 minutes off, the soonest', j0 && j0.key === 'nba:3' && T0.S.bgLearnPlan?.n === 8 && T0.S.bgLearnPlan.at === at(-180), { j0, plan: T0.S.bgLearnPlan });
    const T1 = await tab(day, 1);
    const j1 = await T1.S.bgNextLearn();
    check('…the second read waits for the 5th start (3 hours off): neither game starting within the hour is taken — the later games get it', j1 === null && T1.S.bgLearnPlan?.at === at(180), { j1, plan: T1.S.bgLearnPlan });
    const lm = T1.S.learnModeHtml().replace(/<[^>]+>/g, ' ');
    check('…and 📈 says so: the day\'s reads for NBA, the next from about that time (1.49: its words name the sports)', /today for NBA \(the sports it knows least first\): the next one from about/.test(lm), lm.slice(0, 400));
    // the 2nd read's mark on a game in the window: that one, never the sooner one before it
    const day2 = [over(11, at(-120)), mk(12, at(30)), mk(13, at(60)), mk(14, at(200))];
    const T2 = await tab(day2, 1);
    const j2 = await T2.S.bgNextLearn();
    check('…a mark that falls on a game in the window takes it (the one 60 minutes off), never the one 30 minutes off before it', j2 && j2.key === 'nba:13', { j2, plan: T2.S.bgLearnPlan });
    const T3 = await tab(day, 3);
    check('…none once today\'s three are taken', (await T3.S.bgNextLearn()) === null);
    check('…the day list read through GET only, and never an odds field of it but its three line numbers by the main screen (1.81.0: hmHear)', [T0, T1, T2].every(T => [...T.methods].every(m => m === 'GET') && T.fetched.every(p => /\/day\/next$/.test(p))) && [...oddsRead].every(k => /^(?:overUnder|pointSpread|spreadTeamId)$/.test(k)), [...oddsRead]);
  }

  // ===================================================================== ask 1: while you're away
  {
    const st = {};
    const S = load(['awakeBeat', 'awakeOf', 'awakeTxt', 'awakeHtml', 'awakeReport', 'AWAKE_HOW', 'diagReport'], st, {});
    check('the away record: nothing written as a tab opens (its first beat comes a few seconds later — a tab only glanced at writes nothing)', !('awake' in st), Object.keys(st));
    const t0 = Date.now() - 6 * 3600e3;
    for (let k = 0; k <= 60; k++) S.awakeBeat(t0 + k * 60000); // an hour awake
    S.awakeBeat(t0 + 3 * 3600e3); // asleep two hours
    for (let k = 1; k <= 180; k++) S.awakeBeat(t0 + 3 * 3600e3 + k * 60000); // three more hours awake, to now
    const w = S.awakeOf(t0 + 6 * 3600e3);
    check('…a beat a minute from any Real tab; a silence of 5+ minutes is a gap when no tab ran (from the last beat to the next)', st.awake && st.awake.gaps.length === 1 && st.awake.gaps[0][0] === t0 + 3600e3 && st.awake.gaps[0][1] === t0 + 3 * 3600e3 && w.asleep === 2 * 3600e3 && w.span === 6 * 3600e3, { gaps: st.awake?.gaps, w });
    const tx = S.awakeTxt(t0 + 6 * 3600e3);
    check('…said in words: awake 4 h of the last 6 h, asleep 2 h — no Real tab was running then', /^Awake 4 h of the last 6 h · asleep 2 h \(.+\) — no Real tab was running then$/.test(tx), tx);
    const two = load(['awakeBeat', 'awakeOf'], st, {});
    two.awakeBeat(t0 + 6 * 3600e3 + 30000);
    check('…two tabs share one record: another tab beating doesn\'t make a gap', st.awake.gaps.length === 1, st.awake.gaps);
    const html = S.awakeHtml().replace(/<[^>]+>/g, ' ');
    check('…📈\'s "While you\'re away" box says it keeps learning in any open Real tab and how to keep one awake (a pinned tab, Chrome\'s "Always keep these sites active")', /While you're away/.test(html) && /Always keep these sites active/.test(S.AWAKE_HOW) && html.includes('Always keep these sites active'), html.slice(0, 300));
    check('…and the 🔧 report carries the line', /Learning while away: Awake/.test(S.diagReport()), (S.diagReport().match(/Learning while away[^\n]*/) || [''])[0]);
    const st2 = {}, D = load(['awakeBeat', 'awakeTxt'], st2, { doc: { wasDiscarded: true, hidden: false } });
    D.awakeBeat(Date.now() - 20 * 60000); for (let k = 19; k >= 0; k--) D.awakeBeat(Date.now() - k * 60000);
    check('…a tab Chrome discarded (and loaded again) is counted', /Chrome discarded a Real tab 1× in the last day/.test(D.awakeTxt()), D.awakeTxt());
  }

  // ===================================================================== ask 5: the game's chat in the review
  {
    const S0 = load(['GRADE_SYSTEM', 'GRADE_SCHEMA', 'noteChat', 'chatLine', 'CHAT_KINDS'], {});
    check('the review is told what the chat is for: eyewitness reports only, never its predictions — and each miss says what the chat saw (a kind in capitals)', /THE GAME'S CHAT/.test(S0.GRADE_SYSTEM) && /eyewitness/i.test(S0.GRADE_SYSTEM) && !!S0.GRADE_SCHEMA.properties.misses.items.properties.chat, (S0.GRADE_SYSTEM.match(/[^\n]*THE GAME'S CHAT[^\n]*/) || [''])[0].slice(0, 300));
    const L = {};
    S0.noteChat(L, { pick: 'x', chat: 'INJURY: Allen limped off in the 3rd' }, false);
    check('noteChat: nothing counted for a review that had no chat', !L.chat);
    S0.noteChat(L, { pick: 'Allen Over 10.5 Rebounds', chat: 'INJURY: Allen limped off in the 3rd' }, true);
    S0.noteChat(L, { pick: 'IND +3.5', chat: 'everyone in chat predicted CLE by 10' }, true);
    S0.noteChat(L, { pick: 'Over 220.5', chat: '' }, true);
    S0.noteChat(L, { pick: 'Siakam Over 20.5', chat: 'FOUL TROUBLE: Siakam sat with his 4th foul early in the 3rd' }, true);
    S0.noteChat(L, { pick: 'CLE -7.5', chat: 'the refs swallowed their whistles late' }, true);
    check('…counts the misses reviewed with the chat (5) and what it saw (3): a prediction or the crowd is never a sighting; an unknown kind is OTHER', L.chat.misses === 5 && L.chat.saw === 3 && L.chat.kinds.INJURY?.n === 1 && L.chat.kinds['FOUL TROUBLE']?.n === 1 && L.chat.kinds.OTHER?.n === 1, L.chat);
    const cl = S0.chatLine(L);
    check('chatLine: from 5 misses — "the game\'s chat had seen what beat 3 of 5 misses reviewed with it — …"', /^the game's chat had seen what beat 3 of 5 misses reviewed with it — /.test(cl || '') && /injury ×1/.test(cl), cl);
    check('…none under 5', S0.chatLine({ chat: { misses: 4, saw: 4, kinds: { INJURY: { n: 4 } } } }) === null);

    // the review end to end: the chat read once (GET), the window kept, the box settling a pick the review left void
    const st = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
    const start = Date.now() - 4 * 3600e3, end = start + 2.5 * 3600e3, ts = ms => new Date(ms).toISOString().replace('T', ' ').replace('Z', '000+00');
    const fin = { id: 78, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 108, homeTeamScore: 112,
      awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'IND', name: 'Pacers' }, homeTeam: { id: 2, key: 'CLE', name: 'Cavaliers' }, dateTime: new Date(start).toISOString(), gameEndDateTime: new Date(end).toISOString() };
    const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
    const comments = [{ createdAt: ts(start - 3600e3), plainText: 'who wins tonight? CLE easy' }, { createdAt: ts(start + 30 * 60000), period: 2, plainText: 'Allen just limped off holding his ankle' },
      { createdAt: ts(start + 95 * 60000), period: 4, plainText: 'Siakam is cooking' }, { createdAt: ts(end + 3600e3), plainText: 'gg' }];
    const fetched = [], methods = new Set();
    const f = async (url, init = {}) => { const u = new URL(url), p = u.pathname; fetched.push(p + u.search); methods.add(init.method || 'GET');
      const body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? { playerBoxScores: [pl(1, 'Pascal', 'Siakam', { min: 36, pts: 25, reb: 7 }), pl(2, 'Jarrett', 'Allen', { min: 18, pts: 6, reb: 4 })], gameBoxScore: { periods: [], teamBoxScores: [] } } : /^\/comments\//.test(p) ? { comments } : {};
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    let asked = '';
    const R = load(['gradeOne', 'wrappedFetch', 'getLearn', 'learnBlock'], st, { fetch: f, win: XHR, setTimeout: quick,
      claude: body => { asked = body.messages.map(m => (typeof m.content === 'string' ? m.content : (m.content || []).map(c => c.text || '').join(''))).join('\n');
        return { picks: [{ ref: 'P1', type: 'prop', market: 'Points', pick: 'Siakam Over 20.5', confidence: 70, result: 'void', actual: 'unclear' }, { ref: 'P2', type: 'prop', market: 'Rebounds', pick: 'Allen Over 10.5', confidence: 66, result: 'loss', actual: '4' }],
          projections: [], misses: [{ ref: 'P2', pick: 'Allen Over 10.5 Rebounds', flagged: 'no', underestimated: 'his ankle', reading: 'MINUTES & ROLE TREND', add: '', chat: 'INJURY: Allen limped off holding his ankle in the 2nd quarter' }], reads: [], summary: 's', playbook: [] }; } });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    fetched.length = 0; methods.clear();
    const key = 'pred:nba:78', names = { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] };
    st[key] = { at: start - 3600e3, kind: 'pre', sport: 'nba', label: 'IND @ CLE', names, bar: 60, start: new Date(start).toISOString(), sections: ['GAME'],
      pred: { projected_points: { away: 110, home: 112 }, team_picks: [], player_props: [{ player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '20.5', pick: 'over', confidence: 70, projection: 23 }, { player: 'Jarrett Allen', team: 'CLE', market: 'Rebounds', line: '10.5', pick: 'over', confidence: 66, projection: 11.5 }] } };
    const ok = await R.gradeOne(key, st[key]);
    const ci = asked.indexOf("THE GAME'S CHAT"), chatPart = ci < 0 ? '' : asked.slice(ci, asked.indexOf('\n\nCURRENT PLAYBOOK', ci));
    check('the review reads the game\'s chat once — GET /comments/type/game/entity/78?sport=nba — and is told what was said from the start to a few minutes after the end, oldest first',
      ok && fetched.filter(p => p === '/comments/type/game/entity/78?sport=nba').length === 1 && [...methods].every(m => m === 'GET') && /Allen just limped off[\s\S]*Siakam is cooking/.test(chatPart) && !/who wins tonight|gg/.test(chatPart), { fetched, chatPart: chatPart.slice(0, 400) });
    check('…each line placed in the game: "[period 2, 30 min after the start]"', /\[period 2, 30 min after the start\] Allen just limped off/.test(chatPart), chatPart.slice(0, 300));
    const g = st[key].graded, p1 = g?.picks?.find(p => p.ref === 'P1');
    check('ask 19: a pick the review left void that Real\'s final box settles is settled by the box (Siakam 25 → won), counted — not left out', p1 && p1.result === 'win' && p1.byBox === 'void' && !p1.disputed, p1);
    check('(1.84.0) …and the review\'s reason for its void ("unclear") isn\'t kept as what happened; a pick it could grade keeps its number', p1 && p1.actual === '' && g.picks.find(p => p.ref === 'P2')?.actual === '4', g?.picks?.map(p => [p.ref, p.result, p.actual]));
    const Lr = R.getLearn('nba');
    check('…the miss\'s chat sighting reaches the learner (one miss reviewed with the chat, one seen: INJURY)', Lr.chat?.misses === 1 && Lr.chat?.saw === 1 && Lr.chat?.kinds?.INJURY?.n === 1, Lr.chat);
    for (let i = 0; i < 4; i++) { const L2 = R.getLearn('nba'); L2.chat.misses++; L2.chat.saw++; L2.chat.kinds.INJURY.n++; st['learn:nba'] = L2; }
    const lb = R.learnBlock('nba');
    check('…and from 5 such misses the next readings are told what the chat saw — eyewitness reports only, never its predictions', /What the game's chat saw: the game's chat had seen what beat 5 of 5 misses[^\n]*eyewitness reports only/.test(lb), (lb.match(/What the game's chat saw[^\n]*/) || ['(none)'])[0]);
  }

  // ===================================================================== ask 19: the report's fixes
  {
    const S = load(['GRADE_SYSTEM', 'SOCCER_COLS', 'outProps', 'fitPlayers', 'tableCheck', 'cur'], {});
    check('the review is told Real\'s soccer columns: "chance" is SHOTS, chances created are "cc" (the report\'s Chances Created picks graded two ways) — in its rules and beside each soccer box', /chance = SHOTS/.test(S.SOCCER_COLS) && /cc = chances created/.test(S.SOCCER_COLS) && /"chance" is SHOT ATTEMPTS[^\n]*"cc" is chances created/.test(S.GRADE_SYSTEM));
    // a prop whose player fouled out at the reading's moment: the tracker's price from there
    const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
    const game = { id: 9, sport: 'nba', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 70, homeTeamScore: 72, awayTeamId: 1, homeTeamId: 2 };
    const stats = { playerBoxScores: [pl(1, 'Pascal', 'Siakam', { min: 26, pts: 15, pf: 6, reb: 5 }), pl(2, 'Jarrett', 'Allen', { min: 20, pts: 8, pf: 2, reb: 7 }), pl(2, 'Donovan', 'Mitchell', { min: 24, pts: 18, pf: 1 })],
      gameBoxScore: { teamBoxScores: [], periods: [] }, stats: { injuries: [{ playerId: 'JarrettAllen', player: { firstName: 'Jarrett', lastName: 'Allen' }, status: 'Out', boxScoreLabel: 'Ankle — out' }, { playerId: 'DonovanMitchell', player: { firstName: 'Donovan', lastName: 'Mitchell' }, status: 'Questionable' }] } };
    const rec = { sport: 'nba', names: { a: ['IND', 'Pacers'], h: ['CLE', 'Cavaliers'] }, live: { away: 70, home: 72, period: '3rd', pnum: 3, clock: '6:00' }, frac: 0.375, fracRaw: 0.375, pred: { projected_points: { away: 110, home: 114 } } }; // (as readingSteps' recNow: 18 of 48 minutes left)
    const lend = fn => { Object.assign(S.cur, { liveBox: stats.playerBoxScores, livePeriods: [], liveTeamBox: [], liveInjuries: stats.stats.injuries, preds: {} }); return fn(); };
    const pred = { player_props: [
      { player: 'Pascal Siakam', team: 'IND', market: 'Points', line: '20.5', pick: 'over', confidence: 64, projection: 22, range_low: 14, range_high: 30, alt_line: 'Over 16.5', alt_confidence: 80 },
      { player: 'Jarrett Allen', team: 'CLE', market: 'Rebounds', line: '9.5', pick: 'over', confidence: 70, projection: 10.5, range_low: 7, range_high: 14 },
      { player: 'Donovan Mitchell', team: 'CLE', market: 'Points', line: '25.5', pick: 'over', confidence: 66, projection: 28, range_low: 20, range_high: 34 }] };
    S.outProps(pred, 'nba', rec, game, stats, lend);
    const [sk, al, mi] = pred.player_props;
    check('outProps: a player fouled out at the reading\'s moment — Over 20.5 with 15 needs points he can\'t score: the tracker\'s price (2%), Claude\'s 64 kept as against_own, out_now says why', sk.out_now === 'fouled out' && sk.confidence === 2 && sk.against_own === 64, sk);
    check('…its safer line too (Over 16.5: 2%, Claude\'s 80 kept)', sk.alt_confidence === 2 && sk.alt_against_own === 80, sk);
    check('…a player Real lists out (not a return, not questionable) gets out_now and the tracker\'s price', al.out_now && /out/i.test(al.out_now) && al.against_own === 70 && al.confidence !== 70, al);
    check('…a questionable one is left as Claude read him', !mi.out_now && mi.confidence === 66 && mi.against_own == null, mi);
    // the players brought down to their side (LIV @ CHE's half: 7 listed players added up to 1.37 goals against 1.1 projected)
    const names = { a: ['LIV', 'Liverpool'], h: ['CHE', 'Chelsea'] };
    const rd = { projected_points: { away: 1.1, home: 1.4 }, player_projections: [
      { player: 'Mohamed Salah', team: 'LIV', stats: [{ stat: 'Goals', value: 0.6, low: 0, high: 2 }] }, { player: 'Darwin Nunez', team: 'LIV', stats: [{ stat: 'Goals', value: 0.5 }] }, { player: 'Luis Diaz', team: 'LIV', stats: [{ stat: 'Goals', value: 0.27 }] },
      { player: 'Cole Palmer', team: 'CHE', stats: [{ stat: 'Goals', value: 0.5 }] }] };
    check('tableCheck finds LIV\'s players above LIV (the report\'s "doesn\'t add up")', S.tableCheck(rd, { sport: 'soccer', names }).some(x => x.k === 'players'));
    const fx = S.fitPlayers(rd, { sport: 'soccer', names });
    const v = rd.player_projections.map(p => p.stats[0].value);
    check('fitPlayers: each LIV player scaled so the side\'s players come to its 1.1 (0.48, 0.40, 0.22), his range with it (2 → 1.61), the old number kept; CHE untouched',
      fx.length === 1 && fx[0].side === 'a' && fx[0].from === 1.37 && fx[0].to === 1.1 && v.join() === '0.48,0.4,0.22,0.5' && rd.player_projections[0].stats[0].high === 1.61 && rd.player_projections[0].stats[0].fit_from === 0.6, { fx, v });
    check('…after which tableCheck finds nothing more about the players', !S.tableCheck(rd, { sport: 'soccer', names }).some(x => x.k === 'players'));
    const rl = { projected_points: { away: 1.8, home: 1.0 }, player_projections: [{ player: 'Mohamed Salah', team: 'LIV', stats: [{ stat: 'Goals', value: 1.6, low: 1, high: 3 }] }, { player: 'Darwin Nunez', team: 'LIV', stats: [{ stat: 'Goals', value: 0.5 }] }] };
    const box = [{ teamId: 1, playerId: 'MS', player: { firstName: 'Mohamed', lastName: 'Salah' }, statValues: sv({ goal: 1, min: 50 }) }];
    S.fitPlayers(rl, { sport: 'soccer', names, live: true, box });
    check('…in-game only what is still to come is scaled: Salah keeps the goal he has (1 + 0.6 × 0.8/1.1 = 1.44), Nunez 0.36; his range never under what he has', rl.player_projections[0].stats[0].value === 1.44 && rl.player_projections[1].stats[0].value === 0.36 && rl.player_projections[0].stats[0].low === 1, rl.player_projections.map(p => p.stats[0]));
    check('…one-on-one sports and a reading whose players fit: nothing', S.fitPlayers(rd, { sport: 'tennis', names }).length === 0 && S.fitPlayers({ projected_points: { away: 2, home: 1 }, player_projections: [{ player: 'X Y', team: 'LIV', stats: [{ stat: 'Goals', value: 0.5 }] }] }, { sport: 'soccer', names }).length === 0);
  }

  // ===================================================================== the readings the misses asked for
  const S = load(['askedReadings', 'READING_SYSTEM', 'FIX_BUILT_V', 'fixCover', 'diag'], {});
  const A = 11, H = 22, T = { [A]: { id: A, key: 'ATA', name: 'Atalanta' }, [H]: { id: H, key: 'LEC', name: 'Lecce' } }, tk = t => (t === A ? 'ATA' : t === H ? 'LEC' : 'T' + t);
  const NOW = new Date('2026-12-02T23:30:00Z'), days = n => new Date(+NOW - n * 864e5).toISOString();
  const metaRow = (id, t, home, us, them, ago, sport) => watch({ id, sport, season: 2027, status: 'final', isClosed: true, dateTime: days(ago), homeTeamId: home ? t : 900 + id, awayTeamId: home ? 900 + id : t,
    homeTeamScore: home ? us : them, awayTeamScore: home ? them : us, homeTeam: home ? T[t] : { id: 900 + id, key: 'O' + id }, awayTeam: home ? { id: 900 + id, key: 'O' + id } : T[t], pointSpread: -6.5, overUnder: 221.5, awayMoneyline: 150, homeMoneyline: -170 });
  const mkD = (sport, o = {}) => { const metas = o.metas || [], of = t => metas.filter(m => m.homeTeamId === t || m.awayTeamId === t);
    const game = { id: 1, sport, season: 2027, status: o.live ? 'inprogress' : 'scheduled', dateTime: NOW.toISOString(), awayTeamId: A, homeTeamId: H, awayTeam: T[A], homeTeam: T[H], period: o.period ?? 0, periodName: o.periodName ?? '',
      timeRemainingMinutes: o.trm ?? null, timeRemainingSeconds: o.trs ?? 0, awayTeamScore: o.score?.[0] ?? 0, homeTeamScore: o.score?.[1] ?? 0 };
    return { game, live: !!o.live, stats: o.stats || null, teamIds: [A, H], deep: o.deep || {}, key: [], feeds: [], players: { players: [] }, extra: { pastTalk: {}, ...(o.extra || {}) },
      teamData: [{ team: T[A] }, { games: of(A) }, T[A], { team: T[H] }, { games: of(H) }, T[H]], teamFeeds: [{ games: of(A) }, { games: of(H) }], flow: o.flow || { sched: {}, perTeam: {}, sums: {} }, posts: { posts: [] }, postComments: [] }; };
  const asked = (d, pools = {}) => { const L = []; S.askedReadings(d, L, { tk, sport: d.game.sport, solo: false, game: d.game, pools }); return L.join('\n'); };

  // ---- basketball: BLOWOUTS & DROUGHTS
  {
    // a timeline in flowSummary's shape from each side's points in the 16 steps of regulation (3 minutes each in the NBA)
    const tlOf = (id, tid, home, mine, theirs, ago) => { const cm = [[0, 0]]; for (let k = 0; k < 16; k++) cm.push([cm[k][0] + mine[k], cm[k][1] + theirs[k]]);
      const tl = cm.map(x => (home ? [x[1], x[0]] : [x[0], x[1]])); return { a: home ? 900 + id : tid, h: home ? tid : 900 + id, t: days(ago), lab: ['1st', '2nd', '3rd', '4th'], cum: [0, 4, 8, 12, 16].map(k => tl[k]), fin: tl[16], tl }; };
    const q = parts => parts.flatMap(([f, a]) => [0, 1, 2, 3].map(() => [f / 4, a / 4])); // quarters → 16 steps
    const steps = parts => { const s = q(parts); return [s.map(x => x[0]), s.map(x => x[1])]; };
    const sums = {}, per = { [A]: [], [H]: [] };
    const add = (id, tid, home, [mine, theirs], ago) => { sums[id] = tlOf(id, tid, home, mine, theirs, ago); per[tid].push(String(id)); };
    // ATA (away): two routs — 65-40 at the half, then a 2nd half of 35-35 — and eight even games, 25-25 a quarter
    add(1, A, false, steps([[35, 15], [30, 25], [20, 20], [15, 15]]), 1); add(2, A, false, steps([[35, 15], [30, 25], [20, 20], [15, 15]]), 2);
    for (let i = 3; i <= 10; i++) add(i, A, false, steps([[25, 25], [25, 25], [25, 25], [25, 25]]), i);
    // LEC (home): two games 30-60 down at the half (a 2nd half of 40-45), six even
    add(21, H, true, steps([[15, 30], [15, 30], [20, 25], [20, 20]]), 1); add(22, H, true, steps([[15, 30], [15, 30], [20, 25], [20, 20]]), 2);
    for (let i = 23; i <= 28; i++) add(i, H, true, steps([[25, 25], [25, 25], [25, 25], [25, 25]]), i);
    oddsRead.clear();
    const txt = asked(mkD('nba', { flow: { sched: {}, perTeam: per, sums }, metas: Object.keys(sums).map((id, i) => metaRow(+id, sums[id].a === A || sums[id].h === A ? A : H, sums[id].h === H, 100, 100, i + 1, 'nba')) })), bd = sec(txt, 'BLOWOUTS & DROUGHTS');
    // ATA: up 20+ at the half in 2 — 2nd half 35-35 against its usual (2·35 + 8·50)/10 = 47.0 each way; the margin passes 25 at the half
    // (step 8 = 24'): after it 70 points in 24' = 2.92 a minute, against (2·2.92 + 8·4.17)/10 = 3.92 over the same minutes of its games (−26%)
    check('BLOWOUTS & DROUGHTS (ATA): up 20+ at the half in 2 — the 2nd half 35.0-35.0 against its usual 47.0-47.0', /ATA \(last 10 minute by minute\): up 20\+ at the half in 2: the 2nd half 35\.0-35\.0 \(its usual 47\.0-47\.0\)/.test(bd), bd.slice(0, 500));
    check('…a 25+ margin in 2/10, first at ~24.0\': 2.92 points a minute after it against 3.92 over the same minutes of its games (-26%)', /a 25\+ margin either way in 2\/10 \(first reached at ~24\.0' on average\): 2\.92 points a minute between the two sides after it, against 3\.92 over the same minutes of its games \(-26%\)/.test(bd), bd.slice(0, 700));
    // LEC: down 20+ (−30) at the half in 2 — its 2nd half 40.0 against (2·40 + 6·50)/8 = 47.5; the margin passes 25 at step 7 (21'): after it
    // 96.25 points in 27' = 3.56 a minute against (2·3.56 + 6·4.17)/8 = 4.02 (−11%); down 30+ from the half: 40 in 24' = 1.67 a minute
    // against (2·1.67 + 6·2.08)/8 = 1.98
    check('…(LEC) down 20+ at the half in 2: its 2nd half 40.0 (usual 47.5) · a 25+ margin in 2/8 at ~21.0\': 3.56 against 4.02 (-11%) · down 30+ after the break in 2: 1.67 a minute from there (usual 1.98)',
      /LEC \(last 8 minute by minute\): down 20\+ at the half in 2: its 2nd half 40\.0 \(its usual 47\.5\) · a 25\+ margin either way in 2\/8 \(first reached at ~21\.0' on average\): 3\.56 points a minute between the two sides after it, against 4\.02 over the same minutes of its games \(-11%\) · down 30\+ after the break in 2: 1\.67 points a minute from there \(its usual over those minutes 1\.98\)/.test(bd), bd.slice(0, 900));
    check('…the section reads clean, no odds field of the listed games read', clean(bd) && oddsRead.size === 0, [...oddsRead]);
    // dry spells: four games with a 10+ run of ATA's own (steps 3–4: 8-3, 9-3) followed by 1 and 1 point, the other side answering 6-1, 6-1; four even
    const sums2 = {}, per2 = { [A]: [], [H]: [] };
    const dryM = [6, 6, 8, 9, 1, 1, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6], dryT = [6, 6, 3, 3, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6], even = Array(16).fill(6);
    for (let i = 1; i <= 4; i++) { sums2[40 + i] = tlOf(40 + i, A, false, dryM, dryT, i); per2[A].push(String(40 + i)); }
    for (let i = 5; i <= 8; i++) { sums2[40 + i] = tlOf(40 + i, A, false, even, even, i); per2[A].push(String(40 + i)); }
    const dr = sec(asked(mkD('nba', { flow: { sched: {}, perTeam: per2, sums: sums2 } })), 'BLOWOUTS & DROUGHTS');
    // after its own run (4): 2 points in the next 6' each, 4 or fewer in 100%; after the other side's (4): 12 each, 0%; any 6' stretch:
    // (4·170 + 4·180) / 120 = 11.7, 4 or fewer in 4 of 120 = 3%
    check('…dry spells: after a 10+ run of its own (4): 2.0 points in the next ~6.0\', 4 or fewer in 100% · after the other side\'s (4): 12.0, 0% · any ~6.0\' stretch: 11.7, 3%',
      /dry spells: after a 10\+ run of its own \(4\): 2\.0 points in the next ~6\.0', 4 or fewer in 100% · after the other side's 10\+ run \(4\): 12\.0, 4 or fewer in 0% · any ~6\.0' stretch: 11\.7, 4 or fewer in 3%/.test(dr), dr);
    // live: a 20+ lead, and a 10+ run on tonight's timeline
    const nowTl = (() => { const t = [[0, 0]]; for (let k = 0; k < 16; k++) t.push([t[k][0] + (k < 9 ? 6 : 1), t[k][1] + (k < 8 ? 6 : k < 10 ? 9 : 0)]); return t; })(); // (k ≤ 9 played: LEC 18-7 over the last two steps)
    const dl = mkD('nba', { live: true, period: 3, periodName: '3rd', trm: 6, score: [50, 72], flow: { sched: {}, perTeam: per, sums, now: { tl: nowTl, xNow: 10 / 16 + 0.01 } } });
    const bl = sec(asked(dl), 'BLOWOUTS & DROUGHTS');
    check('…live: "TONIGHT: LEC leads by 22 … — the 20+ / 25+ / 30+ rows" and LEC\'s 10+ run over the last ~6\' — the dry-spell rows', /TONIGHT: LEC leads by 22[^\n]*the 20\+ \/ 25\+ \/ 30\+ rows above[^\n]*LEC has just had a 10\+ run \(18-7 over ~6\.0'\)/.test(bl), (bl.match(/TONIGHT[^\n]*/) || [''])[0]);
    // the league's line: 40+ games on file
    const sums3 = { ...sums };
    for (let i = 0; i < 40; i++) sums3[500 + i] = tlOf(500 + i, 3000 + i, true, ...(i < 10 ? steps([[15, 30], [15, 30], [20, 25], [20, 20]]) : steps([[25, 25], [25, 25], [25, 25], [25, 25]])), 3);
    const lg = sec(asked(mkD('nba', { flow: { sched: {}, perTeam: per, sums: sums3 } })), 'BLOWOUTS & DROUGHTS');
    check('…the league\'s line from 40+ games on file: a side down 20+ at the half and what it scored after the break, the 25+ margins, the sides down 30+', /All NBA games on file \(\d+\): a side down 20\+ at the half \(\d+\) scored [\d.]+ in the 2nd half \(every side [\d.]+\) · a 25\+ margin either way in \d+\/\d+[^\n]*of all games[^\n]*a side down 30\+ after the break/.test(lg), (lg.match(/All NBA[^\n]*/) || ['(none)'])[0]);
  }

  // ---- soccer: POSSESSION & PASSES, EARLY GOALS, CORNERS & SHOTS, REFEREE & LATE CARDS
  {
    const pl = (tid, k) => ({ id: tid * 100 + k, displayName: `${tk(tid)} P${k}`, firstName: tk(tid), lastName: `P${k}` });
    // ATA's last 6 read in full: possession 40 / 40 / 50 / 60 / 60 / 60, passes ∝ possession (8 a point); corners and shots by the share
    const POS = [40, 40, 50, 60, 60, 60], deep = {}, metas = [], sums = {}, ids = [];
    const sev = (m, side) => [m, side, m <= 45 ? 1 : 2, 'G', null];
    const goals = [[sev(5, 'h'), sev(70, 'a')], [sev(10, 'h')], [sev(30, 'a')], [sev(12, 'a'), sev(80, 'h')], [], [sev(8, 'h'), sev(20, 'a'), sev(60, 'a')]]; // ATA away in all
    POS.forEach((pos, i) => {
      const id = 700 + i, opp = 900 + id, g = goals[i], reg = [g.filter(x => x[1] === 'a').length, g.filter(x => x[1] === 'h').length];
      sums[id] = { a: A, h: opp, t: days(i + 1), lab: ['1st', '2nd'], cum: [[0, 0], reg, reg], fin: reg, ev: g, tl: Array.from({ length: 17 }, () => [0, 0]) }; ids.push(String(id));
      const hiPos = pos >= 60, rows = [1, 2, 3].map(k => ({ playerId: A * 100 + k, teamId: A, player: pl(A, k), position: 'M', minutes: 90, statValues: sv({ min: 90, pass: Math.round((pos * [1.0, 0.8, 0.5][k - 1]) / 1), yellow: 0, red: 0 }) }));
      metas.push(metaRow(id, A, false, reg[0], reg[1], i + 1, 'soccer'));
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ pos, pass: pos * 8, cor: hiPos ? 8 : 4, chance: hiPos ? 16 : 10, sot: hiPos ? 4 : 4, yellow: 2, red: 0 }) }, { teamId: opp, statValues: sv({ pos: 100 - pos, pass: (100 - pos) * 8, cor: 3, chance: 8, sot: 3, yellow: 1, red: 0 }) }] },
        playerBoxScores: rows, metadata: { details: [{ label: i < 3 ? 'Main Official - Anthony Taylor' : 'Main Official - Michael Oliver' }] } };
    });
    // LEC's last 4: 60% of the ball
    for (let i = 0; i < 4; i++) { const id = 800 + i, opp = 950 + i; metas.push(metaRow(id, H, true, 1, 1, i + 1, 'soccer'));
      deep[id] = { gameBoxScore: { teamBoxScores: [{ teamId: H, statValues: sv({ pos: 60, pass: 480, cor: 6, chance: 12, sot: 5, yellow: 3, red: 0 }) }, { teamId: opp, statValues: sv({ pos: 40, pass: 320, cor: 2, chance: 7, sot: 2, yellow: 2, red: 0 }) }] }, playerBoxScores: [], metadata: { details: [] } }; }
    const stats = { metadata: { details: [{ label: 'Main Official - Anthony Taylor' }, { label: 'Stadium - Stadio' }] }, playerBoxScores: [], gameBoxScore: { teamBoxScores: [], periods: [] } };
    oddsRead.clear();
    const d = mkD('soccer', { deep, metas, stats, flow: { sched: {}, perTeam: { [A]: ids, [H]: [] }, sums } });
    const txt = asked(d), po = sec(txt, 'POSSESSION & PASSES'), eg = sec(txt, 'EARLY GOALS'), cs = sec(txt, 'CORNERS & SHOTS'), rf = sec(txt, 'REFEREE & LATE CARDS');
    // ATA: 51.7% of the ball, 413.3 passes; under 45% (2): 320, 55%+ (3): 480; tonight (51.7 + 100 − 60)/2 = 45.8% → 8 × 45.8 = 367
    check('POSSESSION & PASSES (ATA): 51.7% of the ball, 413.3 passes a match — under 45% (2) 320.0, 55%+ (3) 480.0 · tonight ~46% from both sides\' usual → ~367 passes',
      /ATA \(last 6 read in full\): 51\.7% of the ball, 413\.3 passes a match — passes by its share: under 45% of the ball \(2\) 320\.0, 55%\+ \(3\) 480\.0 · tonight ~46% from both sides' usual → ~367 passes/.test(po), po.slice(0, 500));
    // its main passer: 40, 40, 50, 60, 60, 60 passes in 90' each — 51.7 a 90; under 45% 40.0, 55%+ 60.0; tonight 310 / (90 × 3.1) × 0.458 × 90 = 45.8
    check('…each regular passer by the share: ATA P1 51.7 a 90, under 45% 40.0 (2), 55%+ 60.0 (3) → ~45.8 at ~46%', /ATA P1 51\.7, under 45% 40\.0 \(2\), 55%\+ 60\.0 \(3\) → ~45\.8 at ~46%/.test(po), (po.match(/passes a 90[^\n]*/) || [''])[0]);
    check('…LEC\'s tonight ~54%', /LEC \(last 4 read in full\): 60\.0% of the ball[^\n]*tonight ~54%/.test(po), po);
    // EARLY GOALS: ATA (away) — scored in the first 15' in 1/6 (12'), conceded in 3/6 (5', 10', 8'); conceded first in 3: won 1 (8' → 2-1),
    // drew 1 (5' → 1-1), lost 1 (10' → 0-1); scored after it in 2; by the 15th in all three
    check('EARLY GOALS (ATA): scored in the first 15\' in 1/6, conceded in them in 3/6 · conceded first in 3: won 1, drew 1, lost 1, scored after it in 2 (by the 15th minute in 3: the same)',
      /ATA \(last 6 minute by minute\): scored in the first 15' in 1\/6, conceded in them in 3\/6 · conceded first in 3: won 1, drew 1, lost 1, scored after it in 2 \(by the 15th minute in 3: won 1, drew 1, lost 1\)/.test(eg), eg);
    // CORNERS & SHOTS: all (6): 6.0 corners, 13.0 shots — 0.46 a shot, 69% off target or blocked; 60%+ (3): 8, 16 — 0.50, 75%; under half (2): 4, 10 — 0.40, 60%
    check('CORNERS & SHOTS (ATA): all (6) 6.0 corners, 13.0 shots — 0.46 a shot, 69% off target or blocked · 60%+ (3) 8.0, 16.0 — 0.50, 75% · under half (2) 4.0, 10.0 — 0.40, 60% · allowed 3.0 corners, 8.0 shots',
      /ATA \(last 6 read in full\): all \(6\): 6\.0 corners, 13\.0 shots — 0\.46 corners a shot, 69% of the shots off target or blocked · with 60%\+ of the ball \(3\): 8\.0 corners, 16\.0 shots — 0\.50 corners a shot, 75% of the shots off target or blocked · with under half \(2\): 4\.0 corners, 10\.0 shots — 0\.40 corners a shot, 60% of the shots off target or blocked · allowed 3\.0 corners, 8\.0 shots a match/.test(cs), cs);
    // REFEREE: Anthony Taylor in 3 of the 10 matches on file: 3 cards a match each; all 10: (6 × 3 + 4 × 5) / 10 = 3.8
    check('REFEREE & LATE CARDS: tonight\'s referee from Real — Anthony Taylor in 3 of the two sides\' last 10 matches: 3.0 cards a match (3, 3, 3), against 3.8 in all 10',
      /Tonight's referee \(from Real\): Anthony Taylor — 3 of the two sides' last 10 matches on file: 3\.0 cards a match \(3, 3, 3\), against 3\.8 in all 10/.test(rf), rf);
    // late cards by the score at 75' from the play by play (the pool): 30 matches, the away side behind at 75' in 10 (2 late cards each), level in 10 (both 1), ahead in 10 (0)
    const pool = Array.from({ length: 30 }, (_, i) => { const st = i < 10 ? [0, 1] : i < 20 ? [1, 1] : [2, 0], cdA = i < 10 ? [[78, 'Y'], [85, 'Y']] : i < 20 ? [[80, 'Y']] : [], cdH = i < 10 ? [] : i < 20 ? [[82, 'Y']] : [[30, 'Y'], [88, 'Y']];
      return { a: 5000 + i, h: 6000 + i, P: 2, sn: [[75, st[0], st[1], 0.5, 0.5]], x: { a: { cd: cdA }, h: { cd: cdH } } }; });
    const rf2 = sec(asked(d, { pbp: pool }), 'REFEREE & LATE CARDS');
    // behind at 75': the away sides in 0–9 (2 each) and the home sides in 20–29 (1 each, the 30' card is no late one) = 30 / 20 = 1.50;
    // level: 20 sides × 1 = 1.00; ahead: the home sides in 0–9 and the away sides in 20–29, none = 0.00
    check('…the cards from the 75th by the score then, every match read play by play: behind 1.50 (20), level 1.00 (20), ahead 0.00 (20)', /a side's cards from the 75th — behind at 75' 1\.50 \(20\), level at 75' 1\.00 \(20\), ahead at 75' 0\.00 \(20\)/.test(rf2), (rf2.match(/All soccer matches[^\n]*/) || ['(none)'])[0]);
    check('…the four soccer sections read clean, no odds field read', [po, eg, cs, rf, rf2].every(clean) && oddsRead.size === 0, [...oddsRead]);
    // live: tonight's share and passes, corners and shots so far
    const dl = mkD('soccer', { deep, metas, live: true, period: 2, periodName: '2nd', trm: 60, score: [0, 1], flow: { sched: {}, perTeam: { [A]: ids, [H]: [] }, sums },
      stats: { ...stats, gameBoxScore: { teamBoxScores: [{ teamId: A, statValues: sv({ pos: 42, pass: 250, cor: 3, chance: 6 }) }, { teamId: H, statValues: sv({ pos: 58, pass: 340, cor: 5, chance: 9 }) }], periods: [] } } });
    const tl = asked(dl);
    check('…live: "TONIGHT so far: 42% of the ball, 250 passes" and "3 corners, 6 shots, 42% of the ball"', /ATA \(last 6[^\n]*\n(  [^\n]*\n)*  TONIGHT so far: 42% of the ball, 250 passes/.test(sec(tl, 'POSSESSION & PASSES')) && /ATA \(last 6[^\n]*\n  TONIGHT so far: 3 corners, 6 shots, 42% of the ball/.test(sec(tl, 'CORNERS & SHOTS')), [sec(tl, 'POSSESSION & PASSES').slice(-200), sec(tl, 'CORNERS & SHOTS').slice(-200)]);
  }

  // ---- the prompt names every new section and what it feeds; the learner files the report's asks under them
  {
    const NEW = ['BLOWOUTS & DROUGHTS', 'POSSESSION & PASSES', 'EARLY GOALS', 'CORNERS & SHOTS', 'REFEREE & LATE CARDS'];
    check('READING_SYSTEM names every new section (1.37)', NEW.every(n => S.READING_SYSTEM.includes(n)) && /Also in soccer \(1\.37\)/.test(S.READING_SYSTEM) && /Also in basketball \(1\.37\)/.test(S.READING_SYSTEM), NEW.filter(n => !S.READING_SYSTEM.includes(n)));
    check('…and tells it a penalty awarded and not yet taken is a goal about three times in four for the usual taker', /a penalty awarded and not yet taken[^.]*three times in four/.test(S.READING_SYSTEM));
    const ASKS = [['soccer', 'POSSESSION SHARE', 'POSSESSION & PASSES'], ['soccer', 'EARLY-GOAL CONCESSION', 'EARLY GOALS'], ['soccer', 'CORNER SOURCE', 'CORNERS & SHOTS'],
      ['soccer', 'PENALTY VAR OUTCOME', 'PENALTIES & SET-PIECE TAKERS'], ['soccer', 'REFEREE CARD RATE', 'REFEREE & LATE CARDS'],
      ['ncaam', 'BLOWOUT SCORING DECAY', 'BLOWOUTS & DROUGHTS'], ['ncaam', 'BLOWOUT PACE', 'BLOWOUTS & DROUGHTS'], ['ncaam', 'TRAILING-TEAM COLLAPSE', 'BLOWOUTS & DROUGHTS'], ['ncaam', 'DROUGHT RISK', 'BLOWOUTS & DROUGHTS']];
    const bad = ASKS.filter(([sp, a, to]) => S.fixCover(a, sp, 3) !== to).map(([sp, a, to]) => `${sp} ${a} → ${S.fixCover(a, sp, 3)} (not ${to})`);
    check(`the report's ${ASKS.length} asks nothing built before are covered now (a record marked under 1.31)`, !bad.length && S.FIX_BUILT_V >= 4, bad);
    check('…never in another sport', !S.fixCover('BLOWOUT PACE', 'soccer', 3) && !S.fixCover('POSSESSION SHARE', 'nba', 3) && !S.fixCover('REFEREE CARD RATE', 'nhl', 3));
    check('…a section\'s own name is a take-deeper ask for a record marked 4, an ask to move for one marked before', S.fixCover('EARLY GOALS', 'soccer', 4) === null && S.fixCover('EARLY GOALS', 'soccer', 3) === 'EARLY GOALS');
  }
  // ---- nothing on file
  {
    for (const sp of ['nba', 'wnba', 'ncaam', 'ncaaw', 'soccer']) for (const live of [false, true]) {
      const d = mkD(sp, live ? { live: true, period: 2, trm: 5, stats: { playerBoxScores: [], gameBoxScore: { teamBoxScores: [], periods: [] } } } : {}), L = [];
      S.askedReadings(d, L, { tk, sport: sp, solo: false, game: d.game, pools: {} });
      if (L.length) check(`${sp}${live ? ' (live)' : ''}: nothing on file → no section`, false, L);
    }
    check('nothing on file (basketball and soccer, pre-game and live): no section', true);
    const crashed = Object.values(S.diag.items || {}).filter(it => /reading section crashed/i.test(it.kind)).map(it => it.detail);
    check('no reading section crashed anywhere in this file', !crashed.length, crashed);
  }
  done();
})();
