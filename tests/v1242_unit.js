// 1.24.2 — what the user asked for after 1.24.1:
//  - "the time left for the picks … real skips times and I want it as live and accurate as possible": the clock between Real's sparse updates
//    and the shown clock's glide are checked in tests/v123_unit.js (dense / sparse / unknown / stopped / glide) and tests/clock.js (browser);
//  - "it needs to realise high percentage polls and people in chat talking about the game can still lose — but it's kind of a good thing on
//    the read for the chats cause it can help read the game without watching it": the crowd rule in both prompts, the game's chat once it
//    is on as its own timed LIVE CHAT section (newest first, eyewitness), and how Real's crowd majorities did, recorded per sport and told to
//    the next readings and shown on 📈.
const { load, check, done } = require('./_script');

(async () => {
  const store = { settings: { minConf: 60, learn: true } };
  const S = load(['brief', 'READING_SYSTEM', 'PICKS_SYSTEM', 'noteCrowd', 'crowdLine', 'refMap', 'getLearn', 'learnBlock', 'updateLearn'], store);
  // ---- the prompts
  check('the reading is told the crowd rule: lopsided polls and confident chat lose often — never move a projection or confidence toward the crowd', /The crowd rule/.test(S.READING_SYSTEM) && /lopsided polls lose often/.test(S.READING_SYSTEM) && /never move a projection or a confidence toward the crowd's side/.test(S.READING_SYSTEM));
  check('…and what the chat is good for: eyewitness reports in-game (a courtside reporter), not predictions', /eyewitness reports of what is happening right now/.test(S.READING_SYSTEM) && /Treat LIVE CHAT like a courtside reporter/.test(S.READING_SYSTEM) && /ignore predictions, hype, jokes and trolling/.test(S.READING_SYSTEM));
  check('poll picks come from the reading\'s own numbers: an 80%+ crowd is no lock', /poll_picks: answer each Real poll with your pick and the crowd split — from your own projections, not the crowd's: a lopsided split \(80%\+\) is no lock/.test(S.READING_SYSTEM));
  check('the picks step: a confidence is never the crowd\'s, and the crowd is never a reason on a card', /a pick's confidence is your chance from the reading, never the crowd's/.test(S.PICKS_SYSTEM) && /never a reason or "against" on a card/.test(S.PICKS_SYSTEM));

  // ---- the game's chat once it is on: LIVE CHAT, newest first, with when it was said
  const now = Date.now(), T = { 1: { id: 1, key: 'IND', name: 'Pacers' }, 2: { id: 2, key: 'CLE', name: 'Cavaliers' } };
  const ts = ms => new Date(ms).toISOString().replace('T', ' ').replace('Z', '123+00'); // (Real writes "2026-10-29 03:09:15.048168+00")
  const base = { teamIds: [1, 2], teamData: [], extra: { pastTalk: {} }, players: { players: [{ id: 9, firstName: 'Pascal', lastName: 'Siakam', teamId: 1 }] }, posts: { posts: [] }, postComments: [], deep: {}, feeds: [], key: [], polls: [] };
  const chat = [{ plainText: 'Mitchell has 3 fouls already', createdAt: ts(now - 9 * 60000), period: 2 }, { plainText: 'Siakam limping after that drive, went to the locker room', createdAt: ts(now - 3 * 60000), period: 2 }, { plainText: 'Cavs by 20 easy lock', createdAt: ts(now - 70 * 60000) }];
  const live = { id: 77, sport: 'nba', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: T[1], homeTeam: T[2], dateTime: new Date(now - 50 * 60000).toISOString(), period: 2, periodName: '2nd', timeRemainingMinutes: 5, timeRemainingSeconds: 10, awayTeamScore: 40, homeTeamScore: 44 };
  const b1 = S.brief({ ...base, game: live, comments: { comments: chat } });
  const lc = (b1.split('# LIVE CHAT')[1] || '').split('\n#')[0];
  check('live: the game\'s chat since the start is its own LIVE CHAT section, newest first, each with its quarter and how long ago', /^ \(Real users talking during this game, newest first — eyewitness reports/.test(lc) && /\n\[2nd quarter, 3 min ago\] Siakam limping[^\n]*\n\[2nd quarter, 9 min ago\] Mitchell has 3 fouls/.test(lc), lc.slice(0, 300));
  check('…what was said before the start stays with the rest (WHAT PEOPLE ON REAL ARE SAYING), not in LIVE CHAT', /# WHAT PEOPLE ON REAL ARE SAYING\n\[game chat\] Cavs by 20 easy lock/.test(b1) && !/Cavs by 20/.test(lc));
  check('…and a player the live chat says is hurt reaches AVAILABILITY CHATTER too', /# AVAILABILITY CHATTER[^\n]*\nPascal Siakam[^\n]*Siakam limping/.test(b1), (b1.match(/# AVAILABILITY CHATTER[^]*?(?=\n#|$)/) || [''])[0].slice(0, 300));
  const pre = { ...live, status: 'scheduled', period: 0, periodName: '', dateTime: new Date(now + 60 * 60000).toISOString(), awayTeamScore: 0, homeTeamScore: 0 };
  const b2 = S.brief({ ...base, game: pre, comments: { comments: chat.map(c => ({ ...c, createdAt: ts(now - 20 * 60000) })) } });
  check('before the game there is no LIVE CHAT: the chat is the crowd\'s talk as before', !/# LIVE CHAT/.test(b2) && /\[game chat\] Siakam limping/.test(b2));

  // ---- how Real's crowd did: the side the crowd backed, by the crowd's share
  const pred = { poll_picks: [
    { poll: 'Total points: over or under 220.5?', pick: 'Under', crowd: '84% Over', confidence: 58 }, // we lost → the crowd won (a two-way question)
    { poll: 'Who wins?', pick: 'Cavaliers', crowd: '72% Cavaliers', confidence: 66 }, // same side, won → the crowd won
    { poll: 'Who wins?', pick: 'Pacers', crowd: '61% Cavaliers', confidence: 55 }, // against the crowd and won → the crowd lost
    { poll: 'Who scores the most points?', pick: 'Siakam', crowd: '58% Mitchell', confidence: 40 }, // against the crowd and lost, more than two answers → not known
    { poll: 'Will the game go to overtime?', pick: 'No', crowd: '91% No', confidence: 90 }, // same side, lost → the crowd lost
  ] };
  const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const L = {}, g = { picks: [{ ref: 'Q1', result: 'loss' }, { ref: 'Q2', result: 'win' }, { ref: 'Q3', result: 'win' }, { ref: 'Q4', result: 'loss' }, { ref: 'Q5', result: 'loss' }] };
  S.noteCrowd(L, g, S.refMap(pred), { sport: 'nba', names, pred });
  check('each graded poll tells whether the crowd\'s side won — known when the reading picked its side, went against it and won, or went against it on a two-way question; otherwise left out', JSON.stringify(L.crowd) === JSON.stringify({ '80–89': { w: 1, n: 1 }, '70–79': { w: 1, n: 1 }, '60–69': { w: 0, n: 1 }, '90+': { w: 0, n: 1 } }), L.crowd);
  check('…too few graded polls (under 5): nothing told yet', S.crowdLine(L) === '');
  S.noteCrowd(L, { picks: [{ ref: 'Q2', result: 'win' }] }, S.refMap(pred), { sport: 'nba', names, pred });
  check('…from 5: "70–79% crowds won 2 of 2 (100%)" and the rest, band by band', S.crowdLine(L) === '60–69% crowds won 0 of 1 (0%) · 70–79% crowds won 2 of 2 (100%) · 80–89% crowds won 1 of 1 (100%) · 90+% crowds won 0 of 1 (0%)', S.crowdLine(L));
  store['learn:nba'] = { ...S.getLearn('nba'), games: 3, crowd: L.crowd };
  const lb = String(S.learnBlock('nba'));
  check('the next readings are told how Real\'s crowd has done — and that a lopsided crowd is no lock', /Real's crowd on its polls \(graded games — the side the crowd backed\): 60–69% crowds won 0 of 1/.test(lb) && /A lopsided crowd is no lock/.test(lb), lb.slice(0, 300));
  done();
})();
