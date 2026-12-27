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
  const S = load(['predHtml', 'onClick', 'view', 'cur', 'ownLines', 'playerPropsHtml', 'propChance', 'riskHtml', 'samePl', 'readTruth', 'gradeReads', 'readSettledAt', 'readMoment', 'finalFacts', 'settings', 'saveSettings', 'keyNow', 'reviveReviews', 'patchSaved'], { settings: { minConf: 60, apiKey: 'sk-ant-old' } });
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
  let h = String(S.predHtml());
  const key = (h.match(/data-act="risk" data-k="(c\|[^"]*CLE -5\.5)"/) || [])[1];
  check('a card\'s risk is a folded button at its foot (closed to start with)', !!key && /<div class="rkf"><button class="rkh" data-act="risk"[^>]*aria-expanded="false"><b>Main risk<\/b><span class="rkc">:<\/span> <span class="(?:dim|g-[a-f])"(?: data-rkp)?>the quarter scoring<\/span>/.test(h) /* (1.70.7 F15: "Main risk: the quarter scoring") */, key);
  const opened = click('risk', key.replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
  check('…a click opens it (no re-draw needed), and the panel remembers it', opened === true && S.view.riskOpen.size === 1, [...S.view.riskOpen]);
  h = String(S.predHtml());
  check('…drawn again (a live re-draw), it is still open', /<div class="rkf open"><button class="rkh" data-act="risk"[^>]*aria-expanded="true">/.test(h));
  check('…and a second click folds it', click('risk', [...S.view.riskOpen][0]) === false && S.view.riskOpen.size === 0);
  { const bal = x => { const o = (String(x).match(/<div\b/g) || []).length, c = (String(x).match(/<\/div>/g) || []).length; return o === c; }, rk = S.riskHtml(pred.team_picks[0], { p: 0.6 }, 'Live: x', 'k');
    check('…its markup is balanced (every card closes where it should — a missing close nested each card in the one before)', bal(rk) && bal(S.predHtml()), { fold: bal(rk), panel: bal(S.predHtml()) }); }

  // the players: a name opens his props, or the panel's own lines
  S.view.tab = 'players';
  h = String(S.predHtml());
  check('Projections: each player\'s name is a button; a player with props in the reading says how many', /<button class="lnk pl" data-act="pl" data-k="ind\|pascal siakam" aria-expanded="false">Pascal Siakam<\/button> <span class="dim small">· 1 prop<\/span>/.test(h) && /data-k="cle\|jarrett allen" aria-expanded="false">Jarrett Allen<\/button><\/td>/.test(h), (h.match(/<button class="lnk pl"[^]*?<\/td>/) || [''])[0]);
  check('…the footer says so', /Tap a player for his props \(or the lines a market would list\)/.test(txtOf(h)));
  S.onClick({ target: { closest: () => ({ dataset: { act: 'pl', k: 'ind|pascal siakam' }, closest: () => null }) } });
  h = String(S.predHtml());
  check('tapping a player with props opens them under him: the reading\'s own line, number in its colour, and what it is (a pick)', /<tr class="plx"><td colspan="\d+"><div class="plp"><div class="dim small">His props in this reading:<\/div><div class="pp"><span class="mk">Points<\/span><b>Over 22\.5<\/b> <span class="g-d">66%<\/span> <span class="dim">· pick · projects 24/.test(h), (h.match(/<div class="plp">[^]{0,300}/) || [''])[0]);
  S.onClick({ target: { closest: () => ({ dataset: { act: 'pl', k: 'cle|jarrett allen' }, closest: () => null }) } });
  h = String(S.predHtml());
  const allen = txtOf((h.match(/data-k="cle\|jarrett allen"[^]*?<\/tr><tr class="plx">([^]*?)<\/tr>/) || [])[1] || '');
  check('a player with no props: the lines a market would list, priced by the panel from his projection — labelled as the panel\'s own, no odds, not graded', /^No props in this reading for him — lines a market would list, priced by the panel from this reading's projection\. Not Real's lines, no odds; not graded\./.test(allen), allen.slice(0, 160));
  const own = S.ownLines(pred.player_projections[1], 'nba', rec), pts = own.find(x => x.market === 'Points'), reb = own.find(x => x.market === 'Rebounds');
  check('…his main line sits next to his projection (Points 13.6 → Over/Under 13.5), then rungs like Real\'s ("10+", "15+", "20+")', !!pts && /^(Over|Under) 13\.5$/.test(pts.lines[0].txt) && pts.lines.slice(1).every(l => /^\d+\+$/.test(l.txt)) && pts.lines.some(l => l.txt === '15+'), pts && pts.lines.map(l => `${l.txt} ${l.c}%`).join(' · '));
  check('…each chance is the same arithmetic the panel uses to check Claude\'s props (propChance), a rung higher is never likelier', !!reb && reb.lines.filter(l => /\+$/.test(l.txt)).every((l, i, a) => !i || l.c <= a[i - 1].c) && Math.abs(reb.lines.find(l => l.txt === '10+').c - Math.round(100 * S.propChance({ projection: 10.2, range_low: 10.2 - 1.2816 * (9 / 2.563), range_high: 10.2 + 1.2816 * (9 / 2.563), at0: 0 }, '10+', true, true))) <= 1, reb && reb.lines.map(l => `${l.txt} ${l.c}%`).join(' · '));
  check('…a stat counted one at a time (blocks 1.4) gets its rungs ("1+" …), the main line standing for the rung it equals ("Under 1.5" = not "2+")', (own.find(x => x.market === 'Blocks')?.lines || []).some(l => l.txt === '1+') && !(own.find(x => x.market === 'Blocks')?.lines || []).some(l => l.txt === '2+'), own.find(x => x.market === 'Blocks')?.lines.map(l => l.txt));
  check('…two names for one player are matched carefully (an initial matches; Jalen ≠ Jaylin)', S.samePl('J. Allen', 'Jarrett Allen') && !S.samePl('Jalen Williams', 'Jaylin Williams') && !S.samePl('Pascal Siakam', 'Jarrett Allen'));
  { // live: a rung he has already reached says so; at the final, every line says how it went
    Object.assign(S.cur, { game: { ...game, status: 'inprogress', period: 3, timeRemainingMinutes: 5, timeRemainingSeconds: 0 }, liveBox: [{ teamId: 2, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ pts: 16, reb: 9 }) }] });
    const live = S.ownLines(pred.player_projections[1], 'nba', rec).find(x => x.market === 'Points');
    check('live: an over rung he has already passed is marked won (16 points: "15+" ✓), nothing else is decided yet', live.lines.find(l => l.txt === '15+')?.mark === 'won' && live.lines.find(l => l.txt === '20+')?.mark === '', live.lines.map(l => `${l.txt}:${l.mark || '-'}`).join(' '));
    Object.assign(S.cur, { game: { ...game, status: 'closed', isClosed: true, period: 4, gameEndDateTime: new Date().toISOString() }, liveBox: [{ teamId: 2, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ pts: 16, reb: 9 }) }] });
    const fin = S.ownLines(pred.player_projections[1], 'nba', rec).find(x => x.market === 'Points');
    check('final: every line says how it went (16 points: "20+" lost)', fin.lines.find(l => l.txt === '20+')?.mark === 'lost' && fin.lines.every(l => l.mark === 'won' || l.mark === 'lost'), fin.lines.map(l => `${l.txt}:${l.mark}`).join(' '));
    Object.assign(S.cur, { game, liveBox: null }); }
  { // an in-game reading: priced on what is still to come from his number at that moment (7 rebounds then: "6+" is no longer a question)
    const liveRec = { ...rec, kind: 'live', live: { away: 50, home: 55, period: '3rd', pnum: 3 } }, pl = { ...pred.player_projections[1], at: { pts: '10', reb: '7', ast: '1', blk: '0' } };
    const reb = S.ownLines(pl, 'nba', liveRec).find(x => x.market === 'Rebounds'), ten = reb && reb.lines.find(l => l.txt === '10+');
    check('in-game: his number at the reading\'s moment counts (7 rebounds, projected 10.2: "10+" priced on 3+ more, ~71% — not the whole 10 afresh)', !!ten && Math.abs(ten.c - Math.round(100 * S.propChance({ projection: 10.2, at0: 7, range_low: 0, range_high: 0 }, '10+', true, true))) <= 1 && !reb.lines.some(l => l.txt === '6+' && l.c < 99), reb && reb.lines.map(l => `${l.txt} ${l.c}%`).join(' · ')); }
  { // baseball: a pitcher's outs from his innings (6.0 IP = 18 outs), and what he allows — never listed as his own "Hits"
    const sp = { player: 'Gerrit Cole', team: 'NYY', stats: [{ stat: 'IP', value: 6, low: 4.1, high: 7.2 }, { stat: 'K', value: 7.2, low: 4, high: 10 }, { stat: 'H', value: 5.1 }, { stat: 'ER', value: 2.3 }, { stat: 'BB', value: 1.8 }] };
    const ln = S.ownLines(sp, 'mlb', { ...rec, sport: 'mlb' }), outs = ln.find(x => x.market === 'Outs Recorded');
    check('baseball: a pitcher\'s "Outs Recorded" reads his innings as outs (IP 6 → 18 outs: the main line "Over/Under 18.5"), his hits are "Hits Allowed", no batting lines', !!outs && outs.proj === 18 && /^(Over|Under) 18\.5$/.test(outs.lines[0].txt) && ln.some(x => x.market === 'Hits Allowed') && !ln.some(x => ['Hits', 'Total Bases', 'RBIs', 'Runs'].includes(x.market)), ln.map(x => `${x.market} ${x.proj}`).join(' · ')); }
  check('tennis, UFC and golf: nothing for the panel to price', S.ownLines(pred.player_projections[0], 'tennis', rec).length === 0 && S.ownLines(pred.player_projections[0], 'golf', rec).length === 0);

  // the reads: questions about what comes after an in-game reading aren't settled from the final box
  { const F = { final: [3, 2], ppg: [1, 0], names: { a: ['BOS', 'Boston', 'Bruins'], h: ['NYR', 'New York', 'Rangers'] } };
    check('"BOS power-play goal (another)" is left to the review (the box counts the one before the reading too)', S.readTruth('BOS power-play goal (another)', 'nhl', F) === null);
    check('…"a home run" is no team (the home side is "home" on its own)', S.readTruth('a home run', 'mlb', { final: [3, 2], hr: [1, 0], names: { a: ['NYY'], h: ['BOS'] } }) === true, S.readTruth('a home run', 'mlb', { final: [3, 2], hr: [1, 0], names: { a: ['NYY'], h: ['BOS'] } }));
    const M = { sc: [1, 0], pnum: 2, REG: 3, names: F.names, ppg: [1, 0], hr: null, reds: null, half: null };
    const g = S.gradeReads({ market_reads: [{ market: 'BOS power-play goal', probability: 30 }, { market: 'a shutout', probability: 20 }] }, 'nhl', F, [], M);
    check('an in-game reading\'s plain "BOS power-play goal" when BOS already had one: not graded (it was about what was still to come); a shutout still is', g[0].result === 'unknown' && g[1].result === 'no', g.map(x => x.result)); }

  // (review of 1.24) minute marks and "in the third" are windows the final box can't settle; "decided by 5 or fewer" still is
  { const F = { final: [3, 2], ppg: [1, 1], reds: [1, 0], names: { a: ['ARS', 'Arsenal'], h: ['CHE', 'Chelsea'] }, ft: [3, 2] };
    const r = m => S.readTruth(m, 'soccer', F);
    check('a minute mark keeps its apostrophe for the window check ("both teams to score by 60\'", "red card 75\'-90\'"), and "in the third" is a part: left to the review', r("Both teams to score by 60'") === null && r("Red card 75'-90'") === null && S.readTruth('Power-play goal in the third', 'nhl', { final: [3, 2], ppg: [1, 1], names: F.names }) === null, [r("Both teams to score by 60'"), r("Red card 75'-90'")]);
    check('…while "both teams to score" and a close game "decided by 5 or fewer" are still settled by the box', r('Both teams to score') === true && S.readTruth('Decided by 5 or fewer points', 'nba', { final: [101, 98], names: { a: ['IND'], h: ['CLE'] } }) === true); }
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
  { const P = load(['READING_SYSTEM', 'PICKS_SYSTEM', 'GRADE_SYSTEM', 'oddsBuilt', 'localStart', 'predHtml', 'view', 'cur'], { settings: { minConf: 60 } });
    check('all three Claude steps are told the game\'s part of the day and never to call a morning or afternoon game a "night" game — "this game", "today" only when it is today', [P.READING_SYSTEM, P.PICKS_SYSTEM, P.GRADE_SYSTEM].every(x => /never call a morning or afternoon game a "night"/i.test(x)) && /say "today" only when that line says today/.test(P.READING_SYSTEM) && /say "today" only when that line says today/.test(P.PICKS_SYSTEM));
    const refused = ['LINE MOVEMENT: how the spread moved', 'MARKET PRICES: what the books charge', 'ODDS SHIFT: …', 'PRICE MOVES: …', 'PROP PRICES: the over/under price on each prop', 'PRICE HISTORY: how each prop price moved', 'PRICING: how the total is priced across books', 'SPREAD MOVEMENT: how the spread moved toward CLE', 'the line moved two points', 'IMPLIED PROBABILITY: what the listed lines imply', 'MONEYLINE: who the moneyline favours', 'PUBLIC SPLITS: share of tickets', 'STEAM MOVES: …', 'SHARP MONEY: …', 'ATS RECORD: each side\'s record against the spread', 'COVER RATE: how often each side covers', 'COVER %: …', 'O/U RECORD: …', 'OVER/UNDER RECORD: how often games went over', 'IMPLIED TEAM TOTALS: …', 'CLV: closing line value', 'RLM: …', 'PROP LINE VS AVERAGE: how often he beats his line', 'HANDLE: where the money is', 'HANDLE %: money on each side', 'HANDLE SPLITS: money vs tickets', 'SHARP VS PUBLIC: …', 'SHARP PLAY: …'];
    const kept = ['QUARTER PACE: points per minute in the first quarter versus the season, to price remaining-quarter overs', 'TEMPO: possessions per minute, to price changes in tempo', 'SHARP DECLINE: shooting after back-to-backs', 'BALL HANDLER PRESSURE: can he handle the press', 'RUNNING OUT OF STEAM: fourth-quarter legs on a back-to-back', 'LINE-UPS: who starts', 'TEMPO: possessions, to better price second-half totals', 'PACE: which helps price second-half totals', 'PACE: needed for the pricing of totals', 'LINE HISTORY: games played together by each forward trio', 'TOTALS HISTORY: combined points in the last 10 meetings', 'CLOSING NUMBERS: each closer\'s saves', 'ROTATION: a better handle on who closes games', 'LINE JUGGLING: forwards moved lines mid-game', 'PUBLIC SIDE: the crowd poll\'s lean on Real'];
    check('the odds filter refuses readings built on odds, prices, lines\' movement or betting — not one that only says what it helps to price, nor "sharp" / "handle" / "steam" in their plain sense', refused.every(P.oddsBuilt) && !kept.some(P.oddsBuilt), [refused.filter(x => !P.oddsBuilt(x)), kept.filter(P.oddsBuilt)]);
    const at = h => P.localStart(new Date(2026, 11, 2, h, 20), new Date(2026, 11, 2, 8, 0));
    check('…with the day: today, tomorrow, or the date', /\(today\) — a morning game/.test(at(11)) && /\(tomorrow\)/.test(P.localStart(new Date(2026, 11, 3, 12, 0), new Date(2026, 11, 2, 21, 0))) && /\(Dec 9\)|\(9 Dec\)/.test(P.localStart(new Date(2026, 11, 9, 12, 0), new Date(2026, 11, 2, 21, 0))), at(11));
    check('the start on the user\'s own clock: 1:20 → a night game (still the night before), 11:20 → morning, 14:20 → afternoon, 19:20 → evening, 22:20 → night — for wording only', /— a night game where the user is \(for wording only/.test(at(1)) && /a morning game/.test(at(11)) && /an afternoon game/.test(at(14)) && /an evening game/.test(at(19)) && /a night game/.test(at(22)) && P.localStart(new Date('x')) === '', at(1));
    const pr = { ...pred, poll_picks: [{ poll: 'Who wins?', pick: 'Cavaliers', confidence: 64, crowd: '58% Cavaliers' }, { poll: 'Total over 220.5?', pick: 'Under', confidence: 57 }] };
    const r2 = { ...rec, pred: pr, graded: { at: Date.now(), picks: [{ ref: 'Q1', type: 'poll', market: 'Who wins?', pick: 'Cavaliers', confidence: 64, result: 'win', actual: 'CLE won 112-104' }, { ref: 'Q2', type: 'poll', market: 'Total over 220.5?', pick: 'Under', confidence: 57, result: 'loss', actual: '216 — no: 216 is under… (as graded)' }] } };
    Object.assign(P.cur, { sport: 'nba', key: 'nba:77', gameId: 77, game, data: r2, preds: { pre: r2, live: null, half: null, live2: null }, phase: 'done' });
    P.view.tab = 'polls'; P.view.userTab = true;
    const h2 = String(P.predHtml()), tx = txtOf(h2);
    check('after the review, each poll pick says whether it won — marked like a pick (won / lost), with what happened (1.29: "Cavaliers" shown as CLE)', /class="row s-won"/.test(h2) && /class="row s-lost"/.test(h2) && /Who wins\? CLE 64% Won — CLE won 112-104/.test(tx), tx.slice(0, 200)); }
  { // polls before the review: the final score settles only what it settles beyond doubt (the 1.24.1 review: a "No" read as "Yes", a
    // margin, a stat battle, a player's over / under and "2+ goals" were all settled on the plain score)
    const P = load(['predHtml', 'view', 'cur'], { settings: { minConf: 60 } });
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
    const rows = String(P.predHtml()).split('<div class="row').slice(1).filter(x => /<span class="dim">/.test(x));
    const got = rows.map(x => (/^ s-won/.test(x) ? 'won' : /^ s-lost/.test(x) ? 'lost' : /^ s-mid/.test(x) ? 'push' : null));
    check('before the review, the final score settles a plain who-wins (a team, or Yes / No on "Will <team> win?" — No the other way round) and a plain game total (1.68.0 (k): and a margin by its own number); a stat battle, a player, a part of the game with no rows, an award wait for the review — pinned off the game page too', JSON.stringify(got) === JSON.stringify(polls.map(x => x[2])), polls.map((x, k) => `${x[0]} ${x[1]} → ${got[k]}`).filter((x, k) => got[k] !== polls[k][2]));
    check('…a settled one says it\'s by the final score until the review confirms', /\(by the final score — the review will confirm\)/.test(txtOf(String(P.predHtml()))));
    const r4 = { ...r3, graded: { at: Date.now(), picks: [{ ref: 'Q12', type: 'poll', market: 'Who wins MVP?', pick: 'Mitchell', result: 'void', actual: "Real's numbers don't name an MVP" }] } };
    Object.assign(P.cur, { data: r4, preds: { pre: r4, live: null, half: null, live2: null } });
    const t4 = txtOf(String(P.predHtml()));
    check('a poll the review couldn\'t settle says so — not "Void" with "he didn\'t play"', /– Who wins MVP\? Mitchell 60% Not settled — the review couldn't tell from Real's numbers/.test(t4) && !/He didn't play/.test(String(P.predHtml())), (t4.match(/Who wins MVP.{0,120}/) || [''])[0]); }
  { // the picks step gets the start on the user's clock too (it writes the reasons, againsts and risks the cards show)
    const bodies = [], reading = { summary: 's', winner: { team: 'Cavaliers', win_probability: 64 }, projected_points: { away: 104, home: 112 }, period_points: [], team_stats: [], market_reads: [], player_projections: [], key_factors: ['k'], risks: ['r'] };
    const C = load(['askClaude'], { settings: { minConf: 60, apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5' } }, { claude: body => { bodies.push(body); return /^You are a sharp/.test(body.system) ? reading : { team_picks: [], player_props: [] }; } });
    await C.askClaude("# GAME\nIND @ CLE — Wed, 02 Dec 2026 16:00:00 GMT\nStart on the user's own clock: Wed 11:00 AM (today) — a morning game where the user is (for wording only: the user's clock, not the venue's local time, so it moves no projection). Wherever this briefing says \"tonight\" it just means this game.", 'Spread: CLE -5.5', 'logs', false, 'nba');
    const pu = (bodies.find(b => !/^You are a sharp/.test(b.system)) || { messages: [{ content: '' }] }).messages[0].content;
    check('the picks step is told the start on the user\'s clock and its part of the day (it never sees the briefing)', /^Pre-game\.\nStart on the user's own clock: Wed 11:00 AM \(today\) — a morning game where the user is/.test(pu) && !/Wherever this briefing/.test(pu), pu.slice(0, 160)); }
  { const D = load(['~lateAct', 'diag', 'pageNetLine'], { settings: { minConf: 60 } }, { win: { webpackChunkreal: Object.assign([], { push(d) { if (d && typeof d[2] === 'function') { const req = id => (String(id) === '68822' ? { Z: { HasAuthInfo: true, GetUrl: () => 'https://web.realapp.com', Game: { Get: async () => ({}) } } } : {}); req.m = { 68822: function () { /* ApiEndpoint publicUrl MobileWebApiEndpoint */ } }; d[2](req); } return 0; } }), Response: class {}, location: { reload() {} }, addEventListener() {} }, doc: { hidden: false, readyState: 'interactive', addEventListener() {} } });
    check('a late start Real\'s own reader handles is no problem to log (the report\'s sign-in line still says it)', /reads through Real's own reader/.test(D.lateAct) && !Object.values(D.diag.items || {}).some(x => /The panel started after Real's page/.test(x.kind)) && /LATE — after Real's page had loaded/.test(D.pageNetLine()), D.lateAct); }
  done();
})();
