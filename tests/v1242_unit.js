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
  const S = load(['brief', 'READING_SYSTEM', 'PICKS_SYSTEM', 'GRADE_SYSTEM', 'noteCrowd', 'crowdLine', 'crowdSide', 'noteFix', 'refMap', 'getLearn', 'learnBlock', 'updateLearn'], store);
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
  check('…and a player the live chat says is hurt reaches AVAILABILITY CHATTER too — first, with how long ago it was said', /# AVAILABILITY CHATTER[^\n]*\nPascal Siakam[^\n]*\[live chat, 3 min ago\] Siakam limping/.test(b1), (b1.match(/# AVAILABILITY CHATTER[^]*?(?=\n#|$)/) || [''])[0].slice(0, 300));
  { const many = Array.from({ length: 25 }, (_, k) => ({ plainText: `Siakam is back and starting ${k}`, createdAt: ts(now - (80 + k) * 60000) }));
    const b3 = S.brief({ ...base, game: live, comments: { comments: [...chat, ...many] } }), av = (b3.match(/# AVAILABILITY CHATTER[^]*?(?=\n#|$)/) || [''])[0];
    check('…even on a busy day: pre-game talk about him never pushes the live report out (the section keeps 20)', /Siakam limping/.test(av), av.split('\n').length); }
  { const ot = { ...live, period: 5, periodName: 'OT' }, b4 = S.brief({ ...base, game: ot, comments: { comments: [{ plainText: 'what a block', createdAt: ts(now - 60000), period: 5 }, { plainText: 'double OT now', createdAt: ts(now - 30000), period: 6 }] } });
    check('LIVE CHAT names overtime as overtime (never a "5th quarter")', /\[2nd overtime, just now\] double OT now\n\[overtime, 1 min ago\] what a block/.test(b4), (b4.split('# LIVE CHAT')[1] || '').slice(0, 300)); }
  const pre = { ...live, status: 'scheduled', period: 0, periodName: '', dateTime: new Date(now + 60 * 60000).toISOString(), awayTeamScore: 0, homeTeamScore: 0 };
  const b2 = S.brief({ ...base, game: pre, comments: { comments: chat.map(c => ({ ...c, createdAt: ts(now - 20 * 60000) })) } });
  check('before the game there is no LIVE CHAT: the chat is the crowd\'s talk as before', !/# LIVE CHAT/.test(b2) && /\[game chat\] Siakam limping/.test(b2));

  // ---- how Real's crowd did: the side the crowd backed, by the crowd's share
  const pred = { poll_picks: [
    { poll: 'Total points: over or under 220.5?', pick: 'Under', crowd: '84% Over', confidence: 58 }, // we lost → the crowd won (a two-way question)
    { poll: 'Who wins?', pick: 'Cavaliers', crowd: '72% Cavaliers', confidence: 66 }, // same side, won → the crowd won
    { poll: 'Who takes this one?', pick: 'Pacers', crowd: 'Cavaliers 61% | Pacers 39%', confidence: 55 }, // against the crowd and won → the crowd lost (written label first, as the briefing does)
    { poll: 'Who scores the most points?', pick: 'Siakam', crowd: '58% Mitchell', confidence: 40 }, // against the crowd and lost, more than two answers → not known
    { poll: 'Will the game go to overtime?', pick: 'No', crowd: '91% No', confidence: 90 }, // same side, lost → the crowd lost
  ] };
  const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const L = {}, g = { picks: [{ ref: 'Q1', result: 'loss' }, { ref: 'Q2', result: 'win' }, { ref: 'Q3', result: 'win' }, { ref: 'Q4', result: 'loss' }, { ref: 'Q5', result: 'loss' }] };
  const game1 = { sport: 'nba', names, pred, label: 'IND @ CLE', start: '2026-12-01T00:00:00Z' };
  S.noteCrowd(L, g, S.refMap(pred), game1);
  check('each graded poll tells whether the crowd\'s side won — known when the reading picked its side, went against it and won, or went against it on a two-way question; otherwise left out', JSON.stringify(L.crowd) === JSON.stringify({ '80–89': { w: 1, n: 1 }, '70–79': { w: 1, n: 1 }, '60–69': { w: 0, n: 1 }, '90+': { w: 0, n: 1 } }), L.crowd);
  check('…too few graded polls (under 5): nothing told yet', S.crowdLine(L) === '');
  S.noteCrowd(L, { picks: [{ ref: 'Q2', result: 'win' }] }, S.refMap(pred), game1);
  check('…the same poll graded again in another reading of the same game (pre-game, live, halftime) counts once', JSON.stringify(L.crowd['70–79']) === JSON.stringify({ w: 1, n: 1 }), L.crowd);
  S.noteCrowd(L, { picks: [{ ref: 'Q2', result: 'win' }] }, S.refMap(pred), { ...game1, start: '2026-12-03T00:00:00Z' }); // (a rematch: another game)
  check('…from 5: "70–79% crowds won 2 of 2 (100%)" and the rest, band by band', S.crowdLine(L) === '60–69% crowds won 0 of 1 (0%) · 70–79% crowds won 2 of 2 (100%) · 80–89% crowds won 1 of 1 (100%) · 90+% crowds won 0 of 1 (0%)', S.crowdLine(L));
  store['learn:nba'] = { ...S.getLearn('nba'), games: 3, crowd: L.crowd };
  const sides = ['84% Over', 'Over 84% | Under 16%', 'Over (84%)', 'Over: 84%', 'Cavaliers 72%, Pacers 28%', 'Mitchell 58% | Siakam 30% | Other 12%', '50% Over / 50% Under', 'Over 84'].map(x => { const c = S.crowdSide(x); return c ? `${c.pct} ${c.label}` : null; });
  check('the crowd\'s side read from any way the split is written — the biggest share, over half and not tied', JSON.stringify(sides) === JSON.stringify(['84 Over', '84 Over', '84 Over', '84 Over', '72 Cavaliers', '58 Mitchell', null, null]), sides);
  const L2 = {}, pred2 = { poll_picks: [{ poll: 'Mitchell points?', pick: 'Donovan Mitchell', crowd: '58% Mitchell' }, { poll: 'Points band?', pick: '30+ points', crowd: '55% 25-29 points' }, { poll: 'Cavs total?', pick: 'Cavaliers Under 112.5', crowd: '84% Cavaliers Over 112.5' }] };
  S.noteCrowd(L2, { picks: [{ ref: 'Q1', result: 'win' }, { ref: 'Q2', result: 'win' }, { ref: 'Q3', result: 'win' }] }, S.refMap(pred2), { ...game1, pred: pred2 });
  check('…wording it can\'t match is left out (not counted as the crowd losing); options that differ only in numbers aren\'t the same; the same team over / under is the other side', JSON.stringify(L2.crowd) === JSON.stringify({ '80–89': { w: 0, n: 1 } }), L2.crowd);
  check('the review never names REAL POLLS (or what people predicted) as the reading that would have warned, nor asks for the crowd\'s lean', /Never name REAL POLLS, or what people predicted, as the reading that would have warned/.test(S.GRADE_SYSTEM));
  { const Lf = { fix: { misses: 0, warned: {}, add: {} } }; S.noteFix(Lf, { pick: 'x', reading: 'REAL POLLS', add: 'PUBLIC SIDE: the crowd poll\'s lean on Real' }, { sport: 'nba', names, sections: ['REAL POLLS'] }); S.noteFix(Lf, { pick: 'y', reading: '', add: 'QUARTER RUNS: 8-0 runs a quarter' }, { sport: 'nba', names });
    check('…and if it does, the learner leaves it out (the crowd\'s record is kept apart)', !Lf.fix.warned['REAL POLLS'] && !Object.keys(Lf.fix.add).some(k => /PUBLIC SIDE/.test(k)) && !!Lf.fix.add['QUARTER RUNS'], Lf.fix); }
  const lb = String(S.learnBlock('nba'));
  check('the next readings are told how Real\'s crowd has done — and that a lopsided crowd is no lock', /Real's crowd on its polls \(graded games — the side the crowd backed\): 60–69% crowds won 0 of 1/.test(lb) && /A lopsided crowd is no lock/.test(lb), lb.slice(0, 300));
  done();
})();
