// 1.24 — what the user asked for after the sign-in nights:
//  - "the cards should have the risk like a folded card to click on instead of hovering": the risk fold opens and folds with a click, and
//    stays open across the live re-draws;
//  - "when pressing on a player on projections show a list of its props if it has props, and if it doesn't make its own props you'd think
//    markets would create": a player's name opens his props (the reading's), or the panel's own market-style lines priced from his
//    projection (labelled as such; no odds; not graded), marked reached / won / lost from Real's box;
//  - the reads' and reviews' health (the "another" power-play goal, a key another tab changed, reviews given up on during a bad night).
require('./_script').always.noCnt = 1; // (1.84.62: the panel's own counted lines at their older chances, tests/_cnt.js — the spreads are tests/v237_spread_unit.js's; what this file checks is something else)
const { load, check, done } = require('./_script');
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));

(async () => {
  const S = load(['onClick', 'view', 'cur', 'samePl', 'finalFacts', 'settings', 'saveSettings', 'keyNow', 'patchSaved'], { settings: { minConf: 60, apiKey: 'sk-ant-old' } });
  const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const game = { id: 77, sport: 'nba', status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'IND', name: 'Pacers' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() };
  const pred = { summary: 's', winner: { team: 'Cavaliers', win_probability: 64 }, projected_points: { away: 104, home: 112 },
    team_picks: [{ market: 'Spread', pick: 'CLE -5.5', confidence: 71, team: 'CLE', counts: 'score', reason: 'r', against: 'a', risk: 'QUARTER SCORING: IND won the 2nd quarter in 7 of 10', risk_clear: 70 }],
    player_props: [{ player: 'Pascal Siakam', market: 'Points', line: '22.5', pick: 'over', projection: 24, confidence: 66, range_low: 16, range_high: 32, reason: 'r', against: 'a' }],
    player_projections: [
      { player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'MIN', value: 34 }, { stat: 'PTS', value: 24, low: 16, high: 32 }, { stat: 'REB', value: 7, low: 4, high: 11 }] },
      { player: 'Jarrett Allen', team: 'CLE', stats: [{ stat: 'MIN', value: 30 }, { stat: 'PTS', value: 13.6, low: 8, high: 20 }, { stat: 'REB', value: 10.2, low: 6, high: 15 }, { stat: 'AST', value: 1.8 }, { stat: 'BLK', value: 1.4 }] }],
    statOrder: ['MIN', 'PTS', 'REB', 'AST', 'BLK'], statLines: [] };
  const rec = { at: Date.now() - 600000, kind: 'pre', sport: 'nba', label: 'IND @ CLE', names, bar: 60, pred };
  Object.assign(S.cur, { sport: 'nba', key: 'nba:77', gameId: 77, game, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done' });
  const click = (act, k) => { const box = { classList: { on: null, toggle(c, v) { this.on = v; } } }; const el = { dataset: { act, k }, closest: () => box, setAttribute() {} }; S.onClick({ target: { closest: () => el } }); return box.classList.on; };

  // the risk fold
  S.view.tab = 'team';

  // the players: a name opens his props, or the panel's own lines
  S.view.tab = 'players';
  S.onClick({ target: { closest: () => ({ dataset: { act: 'pl', k: 'ind|pascal siakam' }, closest: () => null }) } });
  S.onClick({ target: { closest: () => ({ dataset: { act: 'pl', k: 'cle|jarrett allen' }, closest: () => null }) } });
  check('…two names for one player are matched carefully (an initial matches; Jalen ≠ Jaylin)', S.samePl('J. Allen', 'Jarrett Allen') && !S.samePl('Jalen Williams', 'Jaylin Williams') && !S.samePl('Pascal Siakam', 'Jarrett Allen'));
  { // live: a rung he has already reached says so; at the final, every line says how it went
    Object.assign(S.cur, { game: { ...game, status: 'inprogress', period: 3, timeRemainingMinutes: 5, timeRemainingSeconds: 0 }, liveBox: [{ teamId: 2, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ pts: 16, reb: 9 }) }] });
    Object.assign(S.cur, { game: { ...game, status: 'closed', isClosed: true, period: 4, gameEndDateTime: new Date().toISOString() }, liveBox: [{ teamId: 2, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ pts: 16, reb: 9 }) }] });
    Object.assign(S.cur, { game, liveBox: null }); }
  { // an in-game reading: priced on what is still to come from his number at that moment (7 rebounds then: "6+" is no longer a question)
    const liveRec = { ...rec, kind: 'live', live: { away: 50, home: 55, period: '3rd', pnum: 3 } }, pl = { ...pred.player_projections[1], at: { pts: '10', reb: '7', ast: '1', blk: '0' } };
     }
  { // baseball: a pitcher's outs from his innings (6.0 IP = 18 outs), and what he allows — never listed as his own "Hits"
    const sp = { player: 'Gerrit Cole', team: 'NYY', stats: [{ stat: 'IP', value: 6, low: 4.1, high: 7.2 }, { stat: 'K', value: 7.2, low: 4, high: 10 }, { stat: 'H', value: 5.1 }, { stat: 'ER', value: 2.3 }, { stat: 'BB', value: 1.8 }] };
     }

  // the reads: questions about what comes after an in-game reading aren't settled from the final box
  { const F = { final: [3, 2], ppg: [1, 0], names: { a: ['BOS', 'Boston', 'Bruins'], h: ['NYR', 'New York', 'Rangers'] } };
    const M = { sc: [1, 0], pnum: 2, REG: 3, names: F.names, ppg: [1, 0], hr: null, reds: null, half: null };
     }

  // (review of 1.24) minute marks and "in the third" are windows the final box can't settle; "decided by 5 or fewer" still is
  { const F = { final: [3, 2], ppg: [1, 1], reds: [1, 0], names: { a: ['ARS', 'Arsenal'], h: ['CHE', 'Chelsea'] }, ft: [3, 2] };
    const r = m => S.readTruth(m, 'soccer', F);
     }
  // the API key another tab changed: never written back by this tab
  { const store = { settings: { minConf: 60, apiKey: 'sk-ant-old' } };
    const A = load(['settings', 'saveSettings', 'keyNow'], store), B = load(['settings', 'saveSettings', 'keyNow'], store);
    B.settings.apiKey = 'sk-ant-new'; B.saveSettings(); // (the user pastes the new key in tab B)
    A.settings.open = false; A.saveSettings(); // (then collapses the panel in tab A, opened before)
    check('a tab opened before the key changed keeps the new key when it saves (collapsing its panel no longer puts the old key back)', store.settings.apiKey === 'sk-ant-new' && A.keyNow() === 'sk-ant-new', store.settings.apiKey); }
  { const store = { settings: { minConf: 60, apiKey: 'sk-ant-old' } };
    const A = load(['settings', 'saveSettings', 'keyNow'], store), B = load(['settings', 'saveSettings', 'keyNow'], store);
    B.settings.apiKey = ''; B.saveSettings(); // (the user clears the key in tab B)
    A.settings.pinned = false; A.saveSettings(); // (then pins / collapses in tab A)
    check('a key the user cleared in another tab stays cleared: this tab stops using it and never writes it back', store.settings.apiKey === '' && A.keyNow() === '' && B.keyNow() === '', [store.settings.apiKey, A.keyNow()]); }
  { // Real's store: a score Real takes back (a review) is taken — never refused as "backwards" — while an older update is
    const L = load(['storeGame', 'cur', 'clockNow', 'periodLeft'], { settings: { minConf: 60 } });
    const g0 = { id: 7, sport: 'nba', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 5, timeRemainingSeconds: 40, awayTeamScore: 51, homeTeamScore: 48 };
    Object.assign(L.cur, { sport: 'nba', key: 'nba:7', watch: { id: 7, sport: 'nba' }, game: { ...g0 } });
    const T0 = Date.now();
    L.storeGame({ period: 3, timeRemainingMinutes: 5, timeRemainingSeconds: 40, awayTeamScore: 51, homeTeamScore: 48 }, T0 - 4000); // (the first look: not counted)
    L.storeGame({ period: 3, timeRemainingMinutes: 5, timeRemainingSeconds: 39, awayTeamScore: 51, homeTeamScore: 48 }, T0 - 3000);
    L.storeGame({ period: 3, timeRemainingMinutes: 5, timeRemainingSeconds: 38, awayTeamScore: 50, homeTeamScore: 48 }, T0 - 2000); // (a three called a two on review)
    check('Real\'s store: a score Real takes back (51 → 50 on review) is taken, with the clock moving on', L.cur.game.awayTeamScore === 50 && L.cur.game.timeRemainingSeconds === 38, [L.cur.game.awayTeamScore, L.cur.game.timeRemainingSeconds]);
    L.storeGame({ period: 3, timeRemainingMinutes: 5, timeRemainingSeconds: 50, awayTeamScore: 50, homeTeamScore: 48 }, T0 - 1000); // (an older update: the clock behind)
    check('…an update older than what the panel has (Real\'s clock behind it) is refused', L.cur.game.timeRemainingSeconds === 38, L.cur.game.timeRemainingSeconds);
    check('…and soccer\'s extra time has no clock to run: Real\'s minute stays as it is', L.periodLeft({ status: 'inprogress', period: 3, timeRemainingMinutes: 97, timeRemainingSeconds: 0 }, 'soccer') === null); }
  // 1.24.1 — the user's quick check-in: "it says shooting night and it's the morning", poll results, the odds filter's false alarm
  { const P = load(['view', 'cur'], { settings: { minConf: 60 } });
    const refused = ['LINE MOVEMENT: how the spread moved', 'MARKET PRICES: what the books charge', 'ODDS SHIFT: …', 'PRICE MOVES: …', 'PROP PRICES: the over/under price on each prop', 'PRICE HISTORY: how each prop price moved', 'PRICING: how the total is priced across books', 'SPREAD MOVEMENT: how the spread moved toward CLE', 'the line moved two points', 'IMPLIED PROBABILITY: what the listed lines imply', 'MONEYLINE: who the moneyline favours', 'PUBLIC SPLITS: share of tickets', 'STEAM MOVES: …', 'SHARP MONEY: …', 'ATS RECORD: each side\'s record against the spread', 'COVER RATE: how often each side covers', 'COVER %: …', 'O/U RECORD: …', 'OVER/UNDER RECORD: how often games went over', 'IMPLIED TEAM TOTALS: …', 'CLV: closing line value', 'RLM: …', 'PROP LINE VS AVERAGE: how often he beats his line', 'HANDLE: where the money is', 'HANDLE %: money on each side', 'HANDLE SPLITS: money vs tickets', 'SHARP VS PUBLIC: …', 'SHARP PLAY: …'];
    const kept = ['QUARTER PACE: points per minute in the first quarter versus the season, to price remaining-quarter overs', 'TEMPO: possessions per minute, to price changes in tempo', 'SHARP DECLINE: shooting after back-to-backs', 'BALL HANDLER PRESSURE: can he handle the press', 'RUNNING OUT OF STEAM: fourth-quarter legs on a back-to-back', 'LINE-UPS: who starts', 'TEMPO: possessions, to better price second-half totals', 'PACE: which helps price second-half totals', 'PACE: needed for the pricing of totals', 'LINE HISTORY: games played together by each forward trio', 'TOTALS HISTORY: combined points in the last 10 meetings', 'CLOSING NUMBERS: each closer\'s saves', 'ROTATION: a better handle on who closes games', 'LINE JUGGLING: forwards moved lines mid-game', 'PUBLIC SIDE: the crowd poll\'s lean on Real'];
    const at = h => P.localStart(new Date(2026, 11, 2, h, 20), new Date(2026, 11, 2, 8, 0));
    const pr = { ...pred, poll_picks: [{ poll: 'Who wins?', pick: 'Cavaliers', confidence: 64, crowd: '58% Cavaliers' }, { poll: 'Total over 220.5?', pick: 'Under', confidence: 57 }] };
    const r2 = { ...rec, pred: pr, graded: { at: Date.now(), picks: [{ ref: 'Q1', type: 'poll', market: 'Who wins?', pick: 'Cavaliers', confidence: 64, result: 'win', actual: 'CLE won 112-104' }, { ref: 'Q2', type: 'poll', market: 'Total over 220.5?', pick: 'Under', confidence: 57, result: 'loss', actual: '216 — no: 216 is under… (as graded)' }] } };
    Object.assign(P.cur, { sport: 'nba', key: 'nba:77', gameId: 77, game, data: r2, preds: { pre: r2, live: null, half: null, live2: null }, phase: 'done' });
    P.view.tab = 'polls'; P.view.userTab = true;
     }
  { // polls before the review: the final score settles only what it settles beyond doubt (the 1.24.1 review: a "No" read as "Yes", a
    // margin, a stat battle, a player's over / under and "2+ goals" were all settled on the plain score)
    const P = load(['view', 'cur'], { settings: { minConf: 60 } });
    const fin = { ...game, status: 'final', period: 4, periodName: 'Final', awayTeamScore: 104, homeTeamScore: 112 };
    const polls = [['Who wins?', 'Cavaliers', 'won'], ['Who wins?', 'Pacers', 'lost'], ['Will the Cavaliers win?', 'No', 'lost'], ['Will the Cavaliers win?', 'Yes', 'won'], ['Will the Pacers win?', 'No', 'won'],
      ['Will the Cavaliers win by 10+?', 'Yes', 'lost'] /* (1.68.0 (k): a margin settled by its own number — CLE by 8) */, ['Will the Pacers win the rebounding battle?', 'No', null], ['Donovan Mitchell points: over or under 27.5?', 'Under', null], ['Total points: over or under 220.5?', 'Under', 'won'],
      ['Total points: over or under 210.5?', 'Under', 'lost'], ['1st half total points over 110.5?', 'Over', null], ['Who wins MVP?', 'Mitchell', null], ['Will the Cavaliers win?', 'Maybe', null],
      ['Will the Cavaliers win the East?', 'Yes', null], ['Will the Cavaliers win big?', 'Yes', null], ['Will the Cavaliers\' win streak end?', 'Yes', null], ['Who wins the coin toss?', 'Cavaliers', null], ['Who wins the opening tip?', 'Pacers', null], ['Who wins?', 'Cavaliers in OT', null], ['Who wins?', 'Cavaliers by double digits', null],
      ['Total field goals: over or under 80.5?', 'Over', null], ['Total points in the paint: over or under 90.5?', 'Over', null], ['Game 3 total points: over or under 220.5?', 'Under', null], ['Q4 total points over 50.5?', 'Over', null], ['Who will win tonight, Pacers or Cavaliers?', 'Cavaliers', 'won'], ['Total points: over or under 220.5?', 'Under 220.5', 'won']];
    const pr = { ...pred, player_projections: [{ player: 'Donovan Mitchell', team: 'CLE', points: 27 }], poll_picks: polls.map(([poll, pick]) => ({ poll, pick, confidence: 60 })) };
    const r3 = { ...rec, pred: pr };
    Object.assign(P.cur, { sport: 'nba', key: 'nba:77', gameId: null, game: fin, data: r3, preds: { pre: r3, live: null, half: null, live2: null }, phase: 'done' }); // (pinned off the game's page: cur.gameId null)
    P.view.tab = 'polls'; P.view.userTab = true;
    const r4 = { ...r3, graded: { at: Date.now(), picks: [{ ref: 'Q12', type: 'poll', market: 'Who wins MVP?', pick: 'Mitchell', result: 'void', actual: "Real's numbers don't name an MVP" }] } };
    Object.assign(P.cur, { data: r4, preds: { pre: r4, live: null, half: null, live2: null } });
     }
  
  { const D = load(['~lateAct', 'diag', 'pageNetLine'], { settings: { minConf: 60 } }, { win: { webpackChunkreal: Object.assign([], { push(d) { if (d && typeof d[2] === 'function') { const req = id => (String(id) === '68822' ? { Z: { HasAuthInfo: true, GetUrl: () => 'https://web.realapp.com', Game: { Get: async () => ({}) } } } : {}); req.m = { 68822: function () { /* ApiEndpoint publicUrl MobileWebApiEndpoint */ } }; d[2](req); } return 0; } }), Response: class {}, location: { reload() {} }, addEventListener() {} }, doc: { hidden: false, readyState: 'interactive', addEventListener() {} } });
    check('a late start Real\'s own reader handles is no problem to log (the report\'s sign-in line still says it)', /reads through Real's own reader/.test(D.lateAct) && !Object.values(D.diag.items || {}).some(x => /The panel started after Real's page/.test(x.kind)) && /LATE — after Real's page had loaded/.test(D.pageNetLine()), D.lateAct); }
  done();
})();
