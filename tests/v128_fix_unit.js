// 1.28 — the report's false alarms and the minus sign (v1.27.1 report, golf and UFC):
//  - golf's lines are scores to par ("-4.5"): every line reader dropped the minus, so a golf Under -4.5 with its safer Under -2.5 was
//    logged "Safer line isn't safer" (×12), a golf Over projected -3 was cut to 3% by checkProps, fillAlts wrote "Under 6.5" for an
//    Under -4.5 and two shown picks that can both win were logged as ones that can't;
//  - "Pick against its own reading" held a UFC "Total Significant Strikes" against the reading's 0-0 projected score — and the score
//    decided ("✗") totals that aren't the score (tennis aces, football field goals), in scoreDecided and the live tracker.
const { load, check, done } = require('./_script');

const S = load(['numIn', 'pickLine', 'lineIn', 'propChance', 'checkProps', 'fillAlts', 'tidyProps', 'auditPred', 'diag', 'cur', 'shownOf',
  'scoreDecided', 'dropSettled', 'pickState', 'trackPick', 'notScore'], { settings: { minConf: 60 } });
const kinds = () => Object.values(S.diag.items || {});
const noted = re => kinds().filter(x => re.test(x.kind));
const clearDiag = () => { for (const k of Object.keys(S.diag.items || {})) delete S.diag.items[k]; };

// ---- the line readers keep a line's own sign
{
  const R = x => [S.numIn(x), S.pickLine(x), S.lineIn(x)];
  const eq = (x, want) => JSON.stringify(R(x)) === JSON.stringify(want);
  check('"-4.5", "Under -4.5", "Over -4.5" read -4.5 in all three readers', eq('-4.5', [-4.5, -4.5, -4.5]) && eq('Under -4.5', [-4.5, -4.5, -4.5]) && eq('Over -4.5', [-4.5, -4.5, -4.5]), [R('-4.5'), R('Under -4.5'), R('Over -4.5')]);
  check('…the minus sign (U+2212) and the en dash read as a minus', eq('−4.5', [-4.5, -4.5, -4.5]) && eq('Under −4.5', [-4.5, -4.5, -4.5]) && eq('–2.5', [-2.5, -2.5, -2.5]), [R('−4.5'), R('Under −4.5'), R('–2.5')]);
  check('"R2 Under -4.5": the over / under word\'s own line, not the round', S.pickLine('R2 Under -4.5') === -4.5, S.pickLine('R2 Under -4.5'));
  check('a minus that is a dash between numbers is no sign: "1-2" → 1, "4-4-2" → 4', eq('1-2', [1, 1, 1]) && eq('4-4-2', [4, 4, 4]), [R('1-2'), R('4-4-2')]);
  check('"U-21 Over 2.5": numIn 21 as before, pickLine 2.5 — the bare "U" form never takes a sign', S.numIn('U-21 Over 2.5') === 21 && S.pickLine('U-21 Over 2.5') === 2.5 && S.pickLine('U-21') === 21, R('U-21 Over 2.5'));
  check('"+/- 4.5" → 4.5, "DAL +8.5" → 8.5, "+1.5" → 1.5 (unchanged)', eq('+/- 4.5', [4.5, 4.5, 4.5]) && S.pickLine('DAL +8.5') === 8.5 && S.numIn('DAL +8.5') === 8.5 && S.numIn('+1.5') === 1.5, [R('+/- 4.5'), R('DAL +8.5')]);
  check('a hyphen glued to the word is no sign ("Over-2.5" → 2.5), nor a spaced dash ("Over – 2.5" → 2.5)', S.pickLine('Over-2.5') === 2.5 && S.pickLine('Over – 2.5') === 2.5, [S.pickLine('Over-2.5'), S.pickLine('Over – 2.5')]);
  check('ladder rungs and parts of the game read as before: "60+ Yards" 59.5, "1st Half Under 2.5" 2.5, "Under 1st Half 112.5" 112.5, "2–way Over 1.5" 1.5',
    S.lineIn('60+ Yards') === 59.5 && S.numIn('1st Half Under 2.5') === 2.5 && S.pickLine('Under 1st Half 112.5') === 112.5 && S.pickLine('2–way Over 1.5') === 1.5);
}

// ---- golf props: the projection read with its sign
const golfProp = o => ({ player: 'Scottie Scheffler', market: 'Round 2 Score to Par', line: '-4.5', pick: 'under', projection: -6, range_low: -9, range_high: -2, confidence: 58, reason: 'r', against: 'a', ...o });
{
  const o = golfProp({ pick: 'over', projection: -3, range_low: -7, range_high: 0, confidence: 66 });
  S.checkProps({ player_props: [o] });
  check('golf: an Over -4.5 projected -3 keeps its 66% (it used to be cut to 3%: the line was read as +4.5)', o.confidence === 66 && o.against_own == null, { conf: o.confidence, against_own: o.against_own });
  const u = golfProp({ confidence: 70 }), pu = S.propChance(u, '-4.5', false);
  S.checkProps({ player_props: [u] });
  check('golf: an Under -4.5 projected -6 is supported by its own projection (about 70%), and stays as read', pu > 0.6 && pu < 0.8 && u.confidence === 70 && u.against_own == null, [pu, u.confidence]);
  const bad = golfProp({ pick: 'over', projection: -7, range_low: -10, range_high: -4, confidence: 80 });
  S.checkProps({ player_props: [bad] });
  check('…and an Over -4.5 its projection (-7) points against still comes down', bad.against_own === 80 && bad.confidence < 30, { conf: bad.confidence, against_own: bad.against_own });
}

// ---- fillAlts: a safer line on the right side of a negative line
{
  const u = golfProp({ alt_line: '', alt_confidence: 0 });
  S.fillAlts({ player_props: [u], team_picks: [] }, 'golf', 'X', 60, 1);
  const uL = S.numIn(u.alt_line);
  check('golf Under -4.5 (projected -6, range -9 to -2): the safer line is an Under above -4.5 and below 0 ("Under -2.5"), never "Under 6.5"', /^Under -\d/.test(u.alt_line) && uL > -4.5 && uL < 0 && u.alt_confidence >= 60, [u.alt_line, u.alt_confidence]);
  const o = golfProp({ pick: 'over', projection: -3, range_low: -7, range_high: 0, confidence: 55, alt_line: '', alt_confidence: 0 });
  S.fillAlts({ player_props: [o], team_picks: [] }, 'golf', 'X', 60, 1);
  const oL = S.numIn(o.alt_line);
  check('golf Over -4.5 (projected -3): an Over safer line further below (an Over below -4.5), allowed on a negative line', /^Over -\d/.test(o.alt_line) && oL < -4.5 && o.alt_confidence >= 60, [o.alt_line, o.alt_confidence]);
  const st = { player: 'A B', market: 'Steals', line: '0.5', pick: 'over', projection: 0.9, range_low: 0, range_high: 2, confidence: 52, alt_line: '', alt_confidence: 0 };
  S.fillAlts({ player_props: [st], team_picks: [] }, 'nba', 'X', 60, 1);
  check('…a count still never gets "Over -0.5" (an Over 0.5 has nowhere lower to go)', !st.alt_line || S.numIn(st.alt_line) > 0, st.alt_line);
}

// ---- tidyProps: a bare signed alt gets its direction word
{
  const p = { player_props: [golfProp({ alt_line: '-2.5' }), golfProp({ alt_line: '+1.5' }), golfProp({ pick: 'over', alt_line: '−6.5' }), { player: 'X', market: 'Saves', line: 'O 2.5', pick: 'over', alt_line: '1.5' }, { player: 'Y', market: 'Shots', line: 'Under 1.5', pick: 'under', alt_line: 'Under Under 2.5' }] };
  S.tidyProps(p);
  const a = p.player_props.map(t => t.alt_line);
  check('a bare "-2.5" / "+1.5" alt on an Under reads "Under -2.5" / "Under +1.5" (a "+" is a line, not an over); "−6.5" on an Over reads "Over −6.5"; "1.5" and "Under Under 2.5" as before',
    a[0] === 'Under -2.5' && a[1] === 'Under +1.5' && a[2] === 'Over −6.5' && a[3] === 'Over 1.5' && a[4] === 'Under 2.5', a);
  check('…and the main line keeps its sign ("-4.5")', p.player_props[0].line === '-4.5', p.player_props[0].line);
}

// ---- auditPred on the report's golf reading: no false alarms
{
  clearDiag();
  const rec = { at: Date.now(), sport: 'golf', kind: 'pre', label: 'The Open', names: null, pred: { projected_points: { away: 0, home: 0 },
    team_picks: [{ market: 'Winning Score to Par', pick: 'Under -4.5', team: 'game', counts: 'other', confidence: 55, alt_pick: 'Under -2.5', alt_confidence: 72, promoted: true, reason: 'r', against: 'a' },
      { market: 'Low Round Score to Par', pick: 'Over -4.5', team: 'game', counts: 'other', confidence: 70, reason: 'r', against: 'a' }, { market: 'Low Round Score to Par', pick: 'Under -2.5', team: 'game', counts: 'other', confidence: 72, reason: 'r', against: 'a' }],
    player_props: [golfProp({ confidence: 55, alt_line: '-2.5', alt_confidence: 74, promoted: true }), golfProp({ player: 'Rory McIlroy', pick: 'over', confidence: 70, projection: -3, range_low: -7, range_high: 0 }), golfProp({ player: 'Rory McIlroy', line: '-2.5', confidence: 68, projection: -3, range_low: -7, range_high: 0 })] } };
  const shown = S.shownOf(rec.pred).length;
  S.auditPred(rec, null, { status: 'scheduled' });
  check('golf (the report): its safer lines Under -2.5 / "-2.5" on Under -4.5 are safer — no "Safer line isn\'t safer"', shown === 6 && !noted(/Safer line isn't safer/).length, [shown, noted(/Safer line/).map(x => JSON.stringify(x).slice(0, 200))]);
  check('…and Over -4.5 with Under -2.5 can both win (-4 or -3) — no "Shown picks that can\'t both win", for team picks or props', !noted(/can't both win/).length, noted(/can't both win/).map(x => JSON.stringify(x).slice(0, 200)));
  check('…nor any "Pick against its own reading"', !noted(/Pick against its own reading/).length, noted(/against its own/).map(x => JSON.stringify(x).slice(0, 200)));
  clearDiag();
  const tw = { ...rec, pred: { ...rec.pred, team_picks: [{ market: 'Low Round Score to Par', pick: 'Over -2.5', team: 'game', counts: 'other', confidence: 70, reason: 'r', against: 'a' }, { market: 'Low Round Score to Par', pick: 'Under -4.5', team: 'game', counts: 'other', confidence: 72, reason: 'r', against: 'a' }], player_props: [] } };
  S.auditPred(tw, null, { status: 'scheduled' });
  check('…while Over -2.5 with Under -4.5 (no score wins both) is still logged', noted(/can't both win/).length === 1, noted(/can't both win/).map(x => x.kind));
}

// ---- "Pick against its own reading": only a total of the score
{
  clearDiag();
  const ufc = { at: Date.now(), sport: 'ufc', kind: 'pre', label: 'Jones vs Miocic', names: null, pred: { projected_points: { away: 0, home: 0 },
    team_picks: [{ market: 'Total Significant Strikes', pick: 'Over 70.5', team: 'game', counts: 'other', confidence: 78, reason: 'r', against: 'a' }], player_props: [] } };
  S.auditPred(ufc, null, { status: 'scheduled' });
  check('UFC (the report): "Total Significant Strikes" Over 70.5 at a 0-0 projected score is not "against its own reading"', !noted(/Pick against its own reading/).length, noted(/against its own/).map(x => JSON.stringify(x).slice(0, 200)));
  clearDiag();
  const tn = { at: Date.now(), sport: 'tennis', kind: 'pre', label: 'C. Alcaraz vs J. Sinner', names: { a: ['Carlos Alcaraz', 'C. Alcaraz', 'Alcaraz'], h: ['Jannik Sinner', 'J. Sinner', 'Sinner'] }, pred: { projected_points: { away: 13, home: 10 },
    team_picks: [{ market: 'Total Aces', pick: 'Under 12.5', team: 'game', counts: 'other', confidence: 70, reason: 'r', against: 'a' }, { market: 'Total Sets', pick: 'Under 2.5', team: 'game', counts: 'other', confidence: 65, reason: 'r', against: 'a' }], player_props: [] } };
  S.auditPred(tn, null, { status: 'scheduled' });
  check('tennis: "Total Aces" and "Total Sets" aren\'t held against the projected games', !noted(/Pick against its own reading/).length, noted(/against its own/).map(x => JSON.stringify(x).slice(0, 200)));
  clearDiag();
  const nba = { at: Date.now(), sport: 'nba', kind: 'pre', label: 'BOS @ NYK', names: { a: ['BOS', 'Celtics', 'Boston'], h: ['NYK', 'Knicks', 'New York'] }, pred: { projected_points: { away: 105, home: 105 },
    team_picks: [{ market: 'Total Points', pick: 'Over 230.5', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a' }, { market: 'Total Field Goals', pick: 'Under 82.5', team: 'game', counts: 'other', confidence: 70, reason: 'r', against: 'a' }], player_props: [] } };
  S.auditPred(nba, null, { status: 'scheduled' });
  const ag = noted(/Pick against its own reading/), txt = JSON.stringify(ag);
  check('NBA: "Total Points" Over 230.5 at a projected 210 is still logged — and "Total Field Goals" Under 82.5 is not', ag.length === 1 && /Total Points/.test(txt) && !/Field Goals/.test(txt), txt.slice(0, 300));
}

// ---- the score decides only totals of the score
{
  const g = (a, h, sport) => ({ sport, status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 5, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h });
  const tnN = { a: ['Carlos Alcaraz', 'C. Alcaraz', 'Alcaraz'], h: ['Jannik Sinner', 'J. Sinner', 'Sinner'] }, nflN = { a: ['SEA', 'Seahawks', 'Seattle'], h: ['SF', '49ers', 'San Francisco'] }, nbaN = { a: ['BOS', 'Celtics', 'Boston'], h: ['NYK', 'Knicks', 'New York'] };
  const D = (market, pick, game, names, o = {}) => S.scoreDecided({ market, pick, team: 'game', counts: 'other', ...o }, pick, game, names);
  check('tennis "Total Aces Under 2.5" at 2-1 (sets) → not decided (it was ✗: aces aren\'t sets)', D('Total Aces', 'Under 2.5', g(2, 1, 'tennis'), tnN) === null);
  check('tennis "Total Tiebreaks Over 0.5" at 1-0 → not decided (it was ✓)', D('Total Tiebreaks', 'Over 0.5', g(1, 0, 'tennis'), tnN) === null);
  check('tennis "Total Sets Under 2.5" at 2-1 → lost (the tennis score is sets)', D('Total Sets', 'Under 2.5', g(2, 1, 'tennis'), tnN) === 'lost');
  check('NFL "Total Field Goals Made Under 3.5" at 24-17 → not decided (it was ✗)', D('Total Field Goals Made', 'Under 3.5', g(24, 17, 'nfl'), nflN) === null);
  check('NBA "Total Points Over 200.5" at 110-95 → won', D('Total Points', 'Over 200.5', g(110, 95, 'nba'), nbaN, { counts: 'score' }) === 'won');
  const kept = [['Game Total', 'Over 200.5'], ['Total', 'Over 200.5'], ['Total Points (incl. OT)', 'Over 200.5'], ['Full Game Total', 'Over 200.5'], ['Total Points Scored', 'Over 200.5'], ['Combined Total', 'Over 200.5'], ['Total Points O/U', 'Over 200.5'], ['Over/Under', 'Over 200.5']].map(([m, p]) => [m, D(m, p, g(110, 95, 'nba'), nbaN)]);
  check('…as do Game Total, Total, Total Points (incl. OT), Full Game Total, Total Points Scored, Combined Total, O/U', kept.every(([, r]) => r === 'won'), kept);
  check('…a team\'s total: "BOS Team Total" with "BOS Over 105.5" (team BOS) at 110-95 → won; "Celtics Total Points" Under 105.5 → lost',
    D('BOS Team Total', 'BOS Over 105.5', g(110, 95, 'nba'), nbaN, { team: 'BOS', counts: 'score' }) === 'won' && D('Celtics Total Points', 'Under 105.5', g(110, 95, 'nba'), nbaN, { team: '' }) === 'lost');
  check('…soccer "Total Goals O/U" Over 2.5 at 2-1 → won', D('Total Goals O/U', 'Over 2.5', g(2, 1, 'soccer'), { a: ['ATA'], h: ['LEC'] }) === 'won');
  check('…a regulation-only total is left to the tracker (the score as it stands may hold overtime)', D('Total Points Regulation', 'Over 200.5', g(110, 95, 'nba'), nbaN) === null);
  // the panel's mark and a live reading's drop
  S.cur.data = { names: tnN }; S.cur.sport = 'tennis';
  check('pickState: tennis "Total Aces Under 2.5" at 2-1 shows no mark', S.pickState({ market: 'Total Aces', pick: 'Under 2.5', team: 'game' }, g(2, 1, 'tennis')) === null);
  S.cur.data = { names: nflN }; S.cur.sport = 'nfl';
  check('pickState: NFL "Total Field Goals Made Under 3.5" at 24-17 shows no mark', S.pickState({ market: 'Total Field Goals Made', pick: 'Under 3.5', team: 'game' }, g(24, 17, 'nfl')) === null);
  S.cur.data = { names: nbaN }; S.cur.sport = 'nba';
  check('pickState: NBA "Total Points Over 200.5" at 110-95 → won (✓)', S.pickState({ market: 'Total Points', pick: 'Over 200.5', team: 'game', counts: 'score' }, g(110, 95, 'nba')) === 'won');
  const sport0 = { ...g(2, 1), sport: undefined };
  S.cur.data = { names: tnN }; S.cur.sport = 'tennis';
  check('…the sport comes from the panel when Real\'s game object has none (tennis "Total Sets Under 2.5" → lost)', S.pickState({ market: 'Total Sets', pick: 'Under 2.5', team: 'game' }, sport0) === 'lost');
  const p = { team_picks: [{ market: 'Total Aces', pick: 'Under 2.5', team: 'game', counts: 'other', confidence: 70 }, { market: 'Total Sets', pick: 'Under 2.5', team: 'game', counts: 'other', confidence: 70 }], player_props: [] };
  S.dropSettled(p, { ...g(2, 1), sport: undefined }, tnN, 'tennis');
  check('dropSettled (a live tennis reading at 2-1): keeps "Total Aces Under 2.5", drops "Total Sets Under 2.5"', p.team_picks.map(t => t.market).join() === 'Total Aces' && p.removed === 1, p.team_picks.map(t => t.market));
}

// ---- the live tracker: a total that isn't the score isn't tracked as the score
{
  clearDiag();
  const game = { id: 7, sport: 'nfl', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'SEA', name: 'Seahawks' }, homeTeam: { key: 'SF', name: '49ers' }, awayTeamScore: 24, homeTeamScore: 17, period: 3, periodName: '3rd', timeRemainingMinutes: 7, timeRemainingSeconds: 30 };
  const rec = { at: Date.now(), sport: 'nfl', kind: 'live', label: 'SEA @ SF', names: { a: ['SEA', 'Seahawks', 'Seattle'], h: ['SF', '49ers', 'San Francisco'] }, bar: 60, frac: 0.45, fracRaw: 0.45, live: { away: 21, home: 14, period: '3rd' },
    pred: { projected_points: { away: 30, home: 24 }, winner: { team: 'Seahawks', win_probability: 66 }, period_points: [{ period: 'Q4', away: 6, home: 7 }], team_stats: [], market_reads: [], player_props: [],
      team_picks: [{ market: 'Total Field Goals Made', pick: 'Under 3.5', team: 'game', counts: 'other', confidence: 70, reason: 'r', against: 'a' }, { market: 'Total Points', pick: 'Over 50.5', team: 'game', counts: 'score', confidence: 70, reason: 'r', against: 'a' }] } };
  const fg = S.trackPick(rec.pred.team_picks[0], false, rec, game, []), pts = S.trackPick(rec.pred.team_picks[1], false, rec, game, []);
  check('NFL "Total Field Goals Made Under 3.5" at 24-17: not tracked as the score (it was "41 so far, past 3.5" — lost)', fg === null, fg && fg.txt);
  check('…while "Total Points Over 50.5" still is', !!pts && /so far/.test(pts.txt), pts && pts.txt);
  S.auditPred(rec, { stats: { gameBoxScore: { periods: [], teamBoxScores: [] }, playerBoxScores: [] }, extra: { pbp: { 1: {} } }, flow: {} }, game);
  const it = noted(/Pick the live tracker can't read/), txt = JSON.stringify(it);
  check('…and the problem log says why: not the score, no count for it in the live box', it.length === 1 && /Total Field Goals Made/.test(txt) && /why: not the score — the live box has no count for it/.test(txt), txt.slice(0, 400));
}

// ---- notScore itself
{
  const nbaN = { a: ['BOS', 'Celtics', 'Boston'], h: ['NYK', 'Knicks', 'New York'] };
  const score = ['Total Points', 'Game Total', 'Team Total', 'BOS Team Total', 'Boston Celtics Total Points', 'Total Goals O/U', 'Total Points (incl. OT)', 'Full Game Total', 'Total Points Scored', 'Combined Total', 'Total', 'Over/Under', 'Total Runs', 'Total Goals Full Time', '1st Half Total', 'F5 Total Runs', 'First Five Innings Total', 'Total goals rest of game', 'Total Goals 60 Min', 'Alt Total Points (own line)'];
  const other = ['Total Field Goals Made', 'Total Significant Strikes', 'Total Aces', 'Total Tiebreaks', 'Total Hits', 'Total Power Play Goals', 'Total Takedowns Landed', 'Total Birdies'];
  const bad1 = score.filter(m => S.notScore(m, nbaN, 'nba')), bad2 = other.filter(m => !S.notScore(m, nbaN, 'nba'));
  check('notScore: totals of the score read as the score, every way they\'re written', !bad1.length, bad1.map(m => `${m}: ${S.notScore(m, nbaN, 'nba')}`));
  check('notScore: totals of something else don\'t', !bad2.length, bad2);
  check('notScore: tennis "Total Sets" is the score, "Total Games" isn\'t; a regulation-only total is left out only for scoreDecided', !S.notScore('Total Sets', null, 'tennis') && !!S.notScore('Total Games', null, 'tennis') && !!S.notScore('Total Sets', null, 'nba') && !S.notScore('Total Points Regulation', nbaN, 'nba') && !!S.notScore('Total Points Regulation', nbaN, 'nba', false));
}
done();
