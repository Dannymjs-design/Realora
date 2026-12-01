// 1.19.1 — "more picks slip than before" (BOS @ DAL, a live reading made at 45-43 with 3:36 left in the 2nd quarter; about three
// game-minutes and a 12-4 Boston run later the panel said "5 picks have slipped": DAL +8.5, Dallas Mavericks +8.5 (the same bet twice), a 1st-half
// spread with the half all but over, and two props — while the same reading also held Boston Celtics +6.5 on the other side).
// One reading, both sides of one spread, one of them twice: whichever way the game went, something had to "slip".
// Now: one row per bet. The same pick under another name, another rung of the same ladder and the other side of the same market are
// folded into the strongest row; a part of the game that was nearly over when the reading was made isn't shown as a pick.
const { load, check, done } = require('./_script');
const store = { settings: { minConf: 60, learn: true } };
const S = load(['cur', 'sorted', 'shownOf', 'topPicks', 'slippedOf', 'tagBets', 'betOf', 'markClosing', 'foldedHtml', 'shownText', 'updateLearn', 'getLearn', 'loadPreds', 'withRefs', 'PICKS_SYSTEM', 'CLOSING'], store);
const names = { a: ['BOS', 'Celtics', 'Boston', 'Boston Celtics'], h: ['DAL', 'Mavericks', 'Dallas', 'Dallas Mavericks'] };
const T = (market, pick, confidence, team, more = {}) => ({ market, pick, confidence, team, counts: 'score', ...more });
const P = (player, market, pick, line, confidence, more = {}) => ({ player, market, pick, line: String(line), confidence, projection: +line + (pick === 'over' ? 2 : -2), range_low: 0, range_high: 40, ...more });
// the reading as it came back that night (the picks named in the screenshot)
const reading = () => ({ projected_points: { away: 108.5, home: 104.4 }, team_picks: [
  T('Spread', 'Boston Celtics +6.5', 84, 'BOS', { alt_pick: 'BOS +9.5', alt_confidence: 90 }),
  T('Spread', 'DAL +8.5', 74, 'DAL'),
  T('Spread', 'Dallas Mavericks +8.5', 74, 'DAL'),
  T('1st Half Spread', 'Dallas Mavericks +3.5', 67, 'DAL'),
  T('Total Points (live)', 'Over 204.5', 72, 'game', { alt_pick: 'Over 199.5', alt_confidence: 85 }),
  T('Moneyline', 'BOS', 54, 'BOS')],
  player_props: [
    // (at0 = what he had when the reading was made; projections and ranges as a reading would give them)
    P('Derrick White', 'Points', 'under', 17.5, 91, { at0: 6, projection: 12, range_low: 6, range_high: 18 }),
    P('Derrick White', 'Assists', 'under', 4.5, 66, { at0: 2, projection: 3.6, range_low: 1, range_high: 7 }),
    P('Jayson Tatum', 'Points', 'under', 22.5, 60, { at0: 10, projection: 21, range_low: 13, range_high: 30 }),
    P('Kyrie Irving', 'Points', 'under', 21.5, 55, { at0: 8, projection: 19, range_low: 12, range_high: 27, alt_line: 'Under 25.5', alt_confidence: 88 }),
    P('Kyrie Irving', 'Assists', 'over', 4.5, 52, { at0: 2, projection: 4.6, range_low: 2, range_high: 8, alt_line: 'Over 2.5', alt_confidence: 88 })] });
const f0 = (24 + 3.6) / 48; // 3:36 left in the 2nd quarter
const recOf = pred => ({ sport: 'nba', pred, frac: f0, fracRaw: f0, names, live: { away: 45, home: 43, period: '2nd' }, label: 'BOS @ DAL' });
const text = rows => rows.map(([t, isProp]) => S.shownText(t, isProp));

// ---- what bet each pick is
{
  const p = S.tagBets(reading(), names, 'nba'), [bos, dal1, dal2, half, tot] = p.team_picks;
  check('"DAL +8.5" and "Dallas Mavericks +8.5" are one and the same bet', JSON.stringify(dal1.bet) === JSON.stringify(dal2.bet) && dal1.bet.k === 'spread|game' && dal1.bet.d === 'h' && dal1.bet.l === 8.5, dal1.bet);
  check('"Boston Celtics +6.5" is the same market from the other side; its safer line BOS +9.5 is another rung of it', bos.bet.k === 'spread|game' && bos.bet.d === 'a' && bos.bet.l === 6.5 && bos.alt_bet.d === 'a' && bos.alt_bet.l === 9.5, { bet: bos.bet, alt: bos.alt_bet });
  check('the 1st-half spread is a different question from the game spread; the total and the moneyline are their own', half.bet.k === 'spread|1st half' && tot.bet.k === 'total|game|game' && tot.bet.d === 'over' && p.team_picks[5].bet.k === 'moneyline|game', [half.bet.k, tot.bet.k, p.team_picks[5].bet.k]);
  const [w1, w2, , k1] = p.player_props;
  check('props: a player\'s points and his assists are different bets; the safer line is the same bet on another line', w1.bet.k !== w2.bet.k && k1.bet.k === k1.alt_bet.k && k1.alt_bet.l === 25.5 && k1.bet.d === 'under', [w1.bet.k, w2.bet.k]);
}

// ---- the night replayed: before (no folding) and after
{
  const game = { status: 'inprogress', period: 2, timeRemainingMinutes: 0, timeRemainingSeconds: 40, awayTeamScore: 57, homeTeamScore: 47, awayTeamId: 1, homeTeamId: 2 };
  const row = (id, first, last, pts, ast) => ({ playerId: id, teamId: 1, player: { id, firstName: first, lastName: last }, minutes: 18, statValues: [{ label: 'pts', value: pts }, { label: 'ast', value: ast }] });
  S.cur.game = game; S.cur.sport = 'nba';
  // about three game-minutes later, BOS 57-47: White has a third assist, Tatum is up to 15, Irving has his third assist
  S.cur.liveBox = [row(1, 'Derrick', 'White', 8, 3), row(2, 'Jayson', 'Tatum', 15, 2), row(3, 'Kyrie', 'Irving', 10, 3), row(4, 'A', 'B', 2, 0), row(5, 'C', 'D', 2, 0)];
  const old = reading(), slipOld = S.slippedOf(old, recOf(old)).map(x => S.shownText(x.t, x.isProp)), nowPct = S.slippedOf(old, recOf(old)).map(x => `${Math.round(x.st.p * 100)}`);
  check('the tracker\'s numbers match the screenshot (DAL +8.5 ~43%, the 1st-half spread ~0%, White assists ~45%, Tatum ~38%)', Math.abs(+nowPct[0] - 43) <= 8 && +nowPct[2] <= 3 && Math.abs(+nowPct[3] - 45) <= 6 && Math.abs(+nowPct[4] - 38) <= 8, nowPct);
  check('as it was: five picks "slipped" — the same Dallas bet twice among them', slipOld.length === 5 && slipOld.includes('Spread: DAL +8.5') && slipOld.includes('Spread: Dallas Mavericks +8.5') && slipOld.includes('1st Half Spread: Dallas Mavericks +3.5'), slipOld);
  check('…while the same reading also showed the other side of that spread', text(S.shownOf(old)).includes('Spread: Boston Celtics +6.5'));

  const now = S.tagBets(reading(), names, 'nba'); S.markClosing(now, 'nba', recOf(now), f0);
  const TP = S.sorted(now.team_picks), shown = text(S.shownOf(now));
  check('now: one row for the game spread — the stronger side', shown.filter(x => /^Spread:/.test(x)).join() === 'Spread: Boston Celtics +6.5', shown.filter(x => /Spread/.test(x)));
  check('both Dallas rows are folded as the other side of it', TP.folded.filter(f => f.why === 'side').map(f => f.t.pick).sort().join() === 'DAL +8.5,Dallas Mavericks +8.5' && TP.folded.filter(f => f.why === 'side').every(f => f.into.pick === 'Boston Celtics +6.5'), TP.folded.map(f => `${f.t.pick}: ${f.why}`));
  check('the 1st-half spread (15% of the half left when it was read) isn\'t shown as a pick', now.team_picks[3].closing?.what === '1st half' && now.team_picks[3].closing.left === 15 && TP.folded.some(f => f.why === 'closing' && f.t.pick === 'Dallas Mavericks +3.5') && !shown.some(x => /1st Half/.test(x)), now.team_picks[3].closing);
  check('nothing else was touched: the total and every prop row are still there', shown.includes('Total Points (live): Over 204.5') && shown.filter(x => /White|Tatum|Irving/.test(x)).length === 5, shown);
  const slipNow = S.slippedOf(now, recOf(now)).map(x => S.shownText(x.t, x.isProp));
  check('the same three minutes now show two slips — the two props that really moved — not five', slipNow.length === 2 && slipNow.every(x => /White Assists|Tatum Points/.test(x)), slipNow);
  const top = S.topPicks(now).map(x => `${x.isProp ? x.t.player + ' ' : ''}${x.t.market}${x.alt ? ' alt ' + (x.t.alt_pick || x.t.alt_line) : ''} ${Math.round(x.c)}`);
  check('the top picks are unchanged (White points 91, BOS +9.5 90, Kyrie 88 twice, Over 199.5 85) and none is a folded pick', top.length === 5 && /White Points 91/.test(top[0]) && top[1] === 'Spread alt BOS +9.5 90' && top.some(x => x === 'Total Points (live) alt Over 199.5 85') && !top.some(x => /DAL|Dallas/.test(x)), top);
  const html = S.foldedHtml(TP, false), txt = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('the panel says what was folded and why', /One row per bet/.test(txt) && /Spread DAL \+8\.5 74% — the other side of Boston Celtics \+6\.5 \(84%\) — one side per market/.test(txt) && /1st Half Spread Dallas Mavericks \+3\.5 67% — the 1st half was nearly over when this was read/.test(txt), txt.slice(0, 260));
  check('with nothing folded the panel adds nothing', S.foldedHtml(S.sorted(now.player_props), true) === '');
}

// ---- the rules, one at a time
{
  const tag = picks => S.tagBets({ team_picks: picks, player_props: [] }, names, 'nba').team_picks, show = picks => S.sorted(tag(picks));
  let r = show([T('Spread', 'BOS +6.5', 84, 'BOS'), T('Alt Spread', 'Boston Celtics +9.5', 90, 'BOS')]);
  check('two rungs of one ladder as separate picks: one row (the safer one), the other listed as another line of it', r.show.length === 1 && r.show[0].pick === 'Boston Celtics +9.5' && r.folded[0].why === 'rung' && r.folded[0].t.pick === 'BOS +6.5', r.folded.map(f => f.why));
  r = show([T('Total', 'Over 199.5', 85, 'game'), T('Total Points', 'Under 228.5', 80, 'game')]);
  check('Over 199.5 and Under 228.5 — both sides of one total: the stronger stays', r.show.length === 1 && r.show[0].pick === 'Over 199.5' && r.folded[0].why === 'side');
  r = show([T('Spread', 'DAL +8.5', 74, 'DAL'), T('Spread', 'Dallas Mavericks +8.5', 78, 'DAL')]);
  check('the same pick under two names: one row, the higher of the two numbers', r.show.length === 1 && r.show[0].confidence === 78 && r.folded[0].why === 'same');
  r = show([T('Spread', 'BOS -2.5', 55, 'BOS', { alt_pick: 'BOS +6.5', alt_confidence: 84 }), T('Spread', 'DAL +8.5', 74, 'DAL')]);
  check('a safer line standing in for a coin flip counts as the row it is: BOS +6.5 (84) keeps the market, DAL +8.5 folds', r.show.length === 1 && r.show[0].promoted && r.show[0].alt_pick === 'BOS +6.5' && r.folded[0].t.pick === 'DAL +8.5');
  r = show([T('Spread', 'BOS -2.5', 70, 'BOS'), T('Moneyline', 'BOS', 75, 'BOS'), T('1st Half Spread', 'BOS -1.5', 66, 'BOS'), T('BOS Team Total', 'Over 104.5', 68, 'BOS'), T('Total', 'Over 204.5', 72, 'game'), T('DAL Team Total', 'Over 99.5', 64, 'DAL')]);
  check('different questions stay separate: spread, moneyline, 1st-half spread, each team\'s total, the game total', r.show.length === 6 && !r.folded.length, r.show.map(t => t.pick));
  const soc = S.tagBets({ team_picks: [T('Match Result', 'Draw', 62, 'game'), T('Double Chance', 'BOS or Draw', 80, 'BOS'), T('Moneyline', 'BOS', 61, 'BOS'), T('Both Teams to Score', 'Yes', 66, 'game'), T('Both Teams To Score', 'No', 61, 'game')], player_props: [] }, names, 'soccer');
  r = S.sorted(soc.team_picks);
  check('soccer: the draw is left alone, double chance is not the moneyline, and "both teams to score" Yes and No are two sides of one bet', r.show.length === 4 && r.folded.length === 1 && r.folded[0].t.pick === 'No' && r.folded[0].why === 'side', r.show.map(t => t.pick));
  const pr = S.tagBets({ team_picks: [], player_props: [P('Charles De Ketelaere', 'Shots on Target', 'over', 0.5, 82), P('C. De Ketelaere', 'Shots on Target (live line)', 'over', 0.5, 80), P('Charles De Ketelaere', 'Shots', 'over', 1.5, 70), P('Ademola Lookman', 'Shots on Target', 'under', 1.5, 66), P('Ademola Lookman', 'Shots on Target', 'over', 0.5, 71)] }, names, 'soccer');
  r = S.sorted(pr.player_props);
  check('props: the same man and stat under two spellings is one row; his other stat and another player are their own; Over 0.5 and Under 1.5 on one man fold to the stronger', r.show.length === 3 && r.folded.length === 2 && r.folded.some(f => f.why === 'same') && r.folded.some(f => f.why === 'side' && f.t.pick === 'under'), r.folded.map(f => `${f.t.player} ${f.t.pick} ${f.why}`));
  const untagged = [T('Spread', 'BOS +6.5', 84, 'BOS'), T('Spread', 'DAL +8.5', 74, 'DAL')];
  check('a pick whose bet can\'t be told is never folded (a reading with no tags shows as before)', S.sorted(untagged).show.length === 2 && S.sorted([T('Spread', 'BOS +6.5', 84, 'BOS'), T('Spread', 'BOS +6.5', 80, 'BOS')]).show.length === 1);
  check('the bar still decides first: at an 80% bar only the 84% row is a candidate at all', S.sorted(tag([T('Spread', 'BOS +6.5', 84, 'BOS'), T('Spread', 'DAL +8.5', 74, 'DAL')]), 80).show.length === 1 && !S.sorted(tag([T('Spread', 'BOS +6.5', 84, 'BOS'), T('Spread', 'DAL +8.5', 74, 'DAL')]), 80).folded.length);
}

// ---- parts of the game that are nearly over
{
  const mk = (market, pick = 'DAL +3.5') => ({ team_picks: [T(market, pick, 70, 'DAL')], player_props: [P('Jayson Tatum', '1st Half Points', 'over', 12.5, 70)] });
  const at = (min, market, pick) => { const p = mk(market, pick), f = (24 + min) / 48; S.markClosing(p, 'nba', recOf(p), f); return p; };
  check('"less than a fifth left": a 1st-half pick with 3:36 of the half to go is closing; with 6:00 it is not', !!at(3.6, '1st Half Spread').team_picks[0].closing && !at(6, '1st Half Spread').team_picks[0].closing && S.CLOSING === 0.2);
  check('a 2nd-quarter pick with 3:36 of the quarter left (30%) is fine; with 2:00 (17%) it is closing', !at(3.6, '2nd Quarter Spread').team_picks[0].closing && at(2, '2nd Quarter Spread').team_picks[0].closing?.what === '2nd quarter');
  check('a part that hasn\'t started, the rest of the game, the 2nd half and the whole game are never "closing"', !at(2, '3rd Quarter Spread').team_picks[0].closing && !at(2, 'Rest of Game Spread').team_picks[0].closing && !at(2, 'Spread').team_picks[0].closing && !(() => { const p = mk('2nd Half Spread'); S.markClosing(p, 'nba', recOf(p), 2 / 48); return p.team_picks[0].closing; })());
  check('props on that part of the game follow the same rule', at(3.6, 'Spread').player_props[0].closing?.what === '1st half');
}

// ---- the learner counts what the panel showed; older readings are tagged when loaded; grading copies stay clean
{
  const pred = S.tagBets({ winner: { team: 'BOS', win_probability: 54 }, team_picks: [T('Spread', 'Boston Celtics +6.5', 84, 'BOS'), T('Spread', 'DAL +8.5', 74, 'DAL'), T('Total', 'Over 204.5', 55, 'game', { alt_pick: 'Over 199.5', alt_confidence: 85 })], player_props: [] }, names, 'nba');
  const g = { picks: [{ ref: 'T1', type: 'team', result: 'win' }, { ref: 'T2', type: 'team', result: 'loss' }, { ref: 'T3', type: 'team', result: 'loss' }, { ref: 'T3A', type: 'alt', result: 'win' }] };
  const before = { ...(S.getLearn('nba').shown || { w: 0, l: 0 }) };
  S.updateLearn('nba', 'live', g, { bar: 60, pred });
  const sh = S.getLearn('nba').shown;
  check('graded: the folded DAL +8.5 (a loss) is not counted as a shown pick; BOS +6.5 and the safer Over 199.5 are', sh.w - (before.w || 0) === 2 && sh.l - (before.l || 0) === 0, { w: sh.w, l: sh.l });
  store['pred:nba:77'] = { sport: 'nba', names, bar: 60, pred: { team_picks: [T('Spread', 'DAL +8.5', 74, 'DAL'), T('Spread', 'Dallas Mavericks +8.5', 74, 'DAL')], player_props: [] } };
  const loaded = S.loadPreds('pred:nba:77').pre;
  check('a reading saved by 1.19.0 gets its bets tagged when it is loaded, so its rows fold too', loaded.pred.betsV === 1 && S.sorted(loaded.pred.team_picks).show.length === 1);
  const c = S.withRefs(S.markClosing(S.tagBets(reading(), names, 'nba'), 'nba', recOf(reading()), f0));
  check('the copy sent for grading carries none of this bookkeeping', c.team_picks.every(t => !('bet' in t) && !('alt_bet' in t) && !('closing' in t)));
  check('the picks step is told: one pick per question, team keys, and to skip a part of the game with under a fifth left', /ONE PICK PER QUESTION/.test(S.PICKS_SYSTEM) && /never both sides of the same market/.test(S.PICKS_SYSTEM) && /Name teams by their key/.test(S.PICKS_SYSTEM) && /less than a fifth of its time left/.test(S.PICKS_SYSTEM));
}
done();
