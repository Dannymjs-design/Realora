// 1.28 — the report's false alarms and the minus sign (v1.27.1 report, golf and UFC):
//  - golf's lines are scores to par ("-4.5"): every line reader dropped the minus, so a golf Under -4.5 with its safer Under -2.5 was
//    logged "Safer line isn't safer" (×12), a golf Over projected -3 was cut to 3% by checkProps, fillAlts wrote "Under 6.5" for an
//    Under -4.5 and two shown picks that can both win were logged as ones that can't;
//  - "Pick against its own reading" held a UFC "Total Significant Strikes" against the reading's 0-0 projected score — and the score
//    decided ("✗") totals that aren't the score (tennis aces, football field goals), in scoreDecided and the live tracker.
const { load, check, done } = require('./_script');

const S = load(['numIn', 'pickLine', 'lineIn', 'againstProj', 'propChance', 'checkProps', 'fillAlts', 'tidyProps', 'auditPred', 'diag', 'cur', 'shownOf',
  'scoreDecided', 'dropSettled', 'pickState', 'trackPick', 'notScore', 'supportOf'], { settings: { totalsHigh: false, minConf: 60 } });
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
  check('the over / under word takes a sign glued to it too, before a half-point line: "Under-4.5" → -4.5, "Over-2.5" → -2.5, in all three readers (review: the spec\'s -?)', eq('Under-4.5', [-4.5, -4.5, -4.5]) && eq('Over-2.5', [-2.5, -2.5, -2.5]) && eq('Under−4.5', [-4.5, -4.5, -4.5]), [R('Under-4.5'), R('Over-2.5'), R('Under−4.5')]);
  check('…but a whole number glued to it is an age group ("Under-21" → 21, "England Under-21 Over 2.5": pickLine 2.5, numIn 21), and a spaced dash no sign ("Over – 2.5" → 2.5)',
    eq('Under-21', [21, 21, 21]) && S.pickLine('England Under-21 Over 2.5') === 2.5 && S.numIn('England Under-21 Over 2.5') === 21 && S.pickLine('Spain Under-19s Under 3.5') === 3.5 && S.pickLine('Over – 2.5') === 2.5, [R('Under-21'), S.pickLine('England Under-21 Over 2.5'), S.pickLine('Over – 2.5')]);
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
  // (1.84.18, R-011 of the remaster, his "Yes to all eight": the script no longer cuts Claude's number by the pick's own projection — it marks it)
  check('…and an Over -4.5 its projection (-7) points against is on the other side of it (1.84.18: said on the card, its 80% no longer cut)', S.againstProj(bad, bad.line, true) && bad.confidence === 80 && bad.against_own == null, { conf: bad.confidence, against_own: bad.against_own });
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
  clearDiag();
  const glued = { ...rec, pred: { ...rec.pred, team_picks: [{ market: 'Winning Score to Par', pick: 'Under-4.5', team: 'game', counts: 'other', confidence: 55, alt_pick: 'Under-2.5', alt_confidence: 72, promoted: true, reason: 'r', against: 'a' }],
    player_props: [golfProp({ confidence: 55, alt_line: 'Under-2.5', alt_confidence: 74, promoted: true })] } };
  S.auditPred(glued, null, { status: 'scheduled' });
  check('golf with the sign glued to the word ("Under-4.5" with its safer "Under-2.5", a prop\'s safer "Under-2.5"): no "Safer line isn\'t safer" (review: read as 4.5 and 2.5, it was logged again)', !noted(/Safer line isn't safer/).length, noted(/Safer line/).map(x => JSON.stringify(x).slice(0, 200)));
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
  // a regulation-only total: the score while regulation is played, never in overtime (review: brackets slipped past, and a regulation total
  // already decided in regulation was no longer dropped)
  const ot = (a, h, sport, period) => ({ ...g(a, h, sport), period, periodName: 'OT' });
  check('…a regulation-only total in overtime is left to the tracker: NBA 112-110 in OT, "Total Points (Regulation)" / "Total Points Regulation" Over 215.5 → not decided (it was ✓)',
    D('Total Points (Regulation)', 'Over 215.5', ot(112, 110, 'nba', 5), nbaN) === null && D('Total Points Regulation', 'Over 215.5', ot(112, 110, 'nba', 5), nbaN) === null && D('Total Points (60 Min)', 'Over 215.5', ot(112, 110, 'nba', 5), nbaN) === null);
  const stlN = { a: ['STL', 'Blues', 'St. Louis', 'St. Louis Blues'], h: ['CHI', 'Blackhawks', 'Chicago', 'Chicago Blackhawks'] }, nhl2 = { ...g(3, 2, 'nhl'), period: 2, periodName: '2nd' };
  check('…while regulation is played it is the score: NHL 3-2 in the 2nd, "Total Goals Regulation" / "Total Goals 60 Min" / "Total Goals (Regulation)" Under 4.5 → lost; NBA 110-95 in the 3rd, "Total Points Regulation" Over 200.5 → won',
    ['Total Goals Regulation', 'Total Goals 60 Min', 'Total Goals (Regulation)', 'Total Goals 3-Way'].every(m => D(m, 'Under 4.5', nhl2, stlN) === 'lost') && D('Total Points Regulation', 'Over 200.5', g(110, 95, 'nba'), nbaN) === 'won');
  const pr = { team_picks: [{ market: 'Total Goals Regulation', pick: 'Under 4.5', team: 'game', counts: 'score', confidence: 70 }, { market: 'Total Goals 60 Min', pick: 'Under 5.5', team: 'game', counts: 'score', confidence: 70 }], player_props: [] };
  S.dropSettled(pr, nhl2, stlN, 'nhl');
  check('…and a live reading drops the one already lost in regulation (Under 4.5 at 3-2), keeps Under 5.5', pr.team_picks.map(t => t.pick).join() === 'Under 5.5' && pr.removed === 1, pr.team_picks.map(t => t.pick));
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
  check('notScore: tennis "Total Sets" is the score, "Total Games" isn\'t; a regulation-only total is the score (scoreDecided reads it only during regulation)', !S.notScore('Total Sets', null, 'tennis') && !!S.notScore('Total Games', null, 'tennis') && !!S.notScore('Total Sets', null, 'nba') && !S.notScore('Total Points Regulation', nbaN, 'nba') && !S.notScore('Total Points (Regulation)', nbaN, 'nba'));
  // review: the sides' names written with a dot, an apostrophe or "&", a side's nickname, and the other ways of writing the score
  const N = { stl: { a: ['STL', 'Blues', 'St. Louis', 'St. Louis Blues'], h: ['CHI', 'Blackhawks', 'Chicago', 'Chicago Blackhawks'] }, stlc: { a: ['STL', 'Cardinals', 'St. Louis', 'St. Louis Cardinals'], h: ['NYY', 'Yankees', 'New York'] },
    sju: { a: ['SJU', 'Red Storm', "St. John's"], h: ['NOVA', 'Wildcats', 'Villanova'] }, tamu: { a: ['TAMU', 'Aggies', 'Texas A&M'], h: ['LSU', 'Tigers', 'LSU'] }, phi: { a: ['PHI', '76ers', 'Philadelphia', 'Philadelphia 76ers'], h: ['CLE', 'Cavaliers', 'Cleveland'] } };
  const named = [['St. Louis Blues Team Total', N.stl, 'nhl'], ['St. Louis Cardinals Team Total', N.stlc, 'mlb'], ["St. John's Team Total", N.sju, 'ncaam'], ['Texas A&M Team Total', N.tamu, 'ncaaf'], ['Sixers Team Total', N.phi, 'nba'], ['Cavs Total Points', N.phi, 'nba'],
    ['Total Goals incl. OT & Shootout', N.stl, 'nhl'], ['Total Goals Including Overtime and Shootout', N.stl, 'nhl'], ['Total Points Inc. OT', N.phi, 'nba'], ['Total Runs Including Extra Innings', N.stlc, 'mlb'], ['Road Team Total', N.phi, 'nba'], ['Visitor Team Total', N.phi, 'nba'],
    ['Total Goals 2-Way', N.stl, 'nhl'], ['Projected Total', N.phi, 'nba'], ['Atlético Madrid Total Goals', { a: ['ATM', 'Atlético Madrid'], h: ['BAR', 'Barcelona'] }, 'soccer'], ['Las Vegas Aces Team Total', { a: ['LV', 'Aces', 'Las Vegas'], h: ['NY', 'Liberty'] }, 'wnba'], ['Eagles Team Total', null, 'nfl']];
  const bad3 = named.filter(([m, n, sp]) => S.notScore(m, n, sp));
  check('notScore (review): a side\'s name with a dot, an apostrophe or "&", its nickname, "incl. OT & Shootout", "Inc. OT", "Including Extra Innings", "Road / Visitor Team Total", "2-Way", "Projected Total" are the score', !bad3.length, bad3.map(([m, n, sp]) => `${m}: ${S.notScore(m, n, sp)}`));
  const other2 = [['Total Field Goals Made', N.phi, 'nba'], ['Total Significant Strikes', null, 'ufc'], ['Total Aces', null, 'tennis'], ['Total Tiebreaks', null, 'tennis'], ['Total Games', null, 'tennis'], ['Total Bench Points', N.phi, 'nba'], ['Total Power Play Goals', N.stl, 'nhl'], ['Total Bases', N.stlc, 'mlb'], ['Total Eagles', null, 'golf'], ['Total Points Off Turnovers', N.phi, 'nba']];
  const bad4 = other2.filter(([m, n, sp]) => !S.notScore(m, n, sp));
  check('…while what a total names besides the score still isn\'t (field goals, strikes, aces, tiebreaks, games, bench points, power-play goals, bases, eagles in golf, points off turnovers)', !bad4.length, bad4.map(([m]) => m));
}

// ---- review: team totals named by a side's other names, and the score's other spellings, are tracked and settled again
{
  clearDiag();
  const stlN = { a: ['STL', 'Blues', 'St. Louis', 'St. Louis Blues'], h: ['CHI', 'Blackhawks', 'Chicago', 'Chicago Blackhawks'] };
  const game = { id: 9, sport: 'nhl', status: 'inprogress', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'STL', name: 'Blues' }, homeTeam: { key: 'CHI', name: 'Blackhawks' }, awayTeamScore: 2, homeTeamScore: 1, period: 2, periodName: '2nd', timeRemainingMinutes: 10, timeRemainingSeconds: 0 };
  const rec = { at: Date.now(), sport: 'nhl', kind: 'live', label: 'STL @ CHI', names: stlN, bar: 60, frac: 0.6, fracRaw: 0.6, live: { away: 1, home: 1, period: '2nd' },
    pred: { projected_points: { away: 3.4, home: 2.6 }, winner: { team: 'Blues', win_probability: 60 }, period_points: [], team_stats: [], market_reads: [], player_props: [], team_picks: [] } };
  const t = { market: 'St. Louis Blues Team Total', pick: 'Over 2.5', team: 'STL', counts: 'score', confidence: 60 };
  S.cur.livePeriods = [];
  const r = S.trackPick(t, false, rec, game, []);
  check('NHL STL @ CHI, 2-1 in the 2nd: "St. Louis Blues Team Total" Over 2.5 (team STL) is tracked again ("2 so far, needs 1 more…")', !!r && /^2 so far, needs 1 more/.test(r.txt), r && r.txt);
  S.cur.livePeriods = [{ awayTeamScore: 1, homeTeamScore: 1 }, { awayTeamScore: 2, homeTeamScore: 0 }, { awayTeamScore: 1, homeTeamScore: 1 }];
  const fin = S.trackPick(t, false, rec, { ...game, status: 'final', period: 3, periodName: 'Final', timeRemainingMinutes: 0, awayTeamScore: 4, homeTeamScore: 2 }, []);
  check('…and settled at the final (4-2: "4 so far, past 2.5" → won)', !!fin && fin.done === 'won', fin && `${fin.txt} ${fin.done}`);
  S.cur.livePeriods = [];
  check('…scoreDecided: its Under 1.5 at 2-1 → lost (dropped from a live reading again)', S.scoreDecided({ ...t, pick: 'Under 1.5' }, 'Under 1.5', game, stlN, 'nhl') === 'lost');
  const pre = { ...rec, kind: 'pre', frac: 1, fracRaw: 1, live: null, pred: { ...rec.pred, projected_points: { away: 2.8, home: 2.4 } } };
  const ko = { ...game, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true }, so = S.supportOf({ ...t, pick: 'Over 3.5', confidence: 88 }, false, false, pre, ko, []);
  check('…supportOf: an 88% Over 3.5 on a 2.8 projection is priced again (about 31%), so the caps hold', Number.isFinite(so) && so > 20 && so < 45, so);
  const tot = S.trackPick({ market: 'Total Goals incl. OT & Shootout', pick: 'Under 1.5', team: 'game', counts: 'score', confidence: 60 }, false, rec, game, []);
  check('…"Total Goals incl. OT & Shootout" Under 1.5 at 2-1 → lost: "3 so far, past 1.5"', !!tot && tot.done === 'lost' && /3 so far, past 1\.5/.test(tot.txt), tot && tot.txt);
  const glued = S.trackPick({ market: 'Total Goals', pick: 'Over-4.5', team: 'game', counts: 'score', confidence: 60 }, false, rec, game, []);
  check('…a minus glued to a total of the score\'s line ("Over-4.5") is a dash: 3 so far, needs 2 more — never won at once', !!glued && !glued.done && /^3 so far, needs 2 more/.test(glued.txt), glued && glued.txt);
  // NBA: a side's nickname in the market, with its team set
  const phiN = { a: ['PHI', '76ers', 'Philadelphia', 'Philadelphia 76ers'], h: ['CLE', 'Cavaliers', 'Cleveland', 'Cleveland Cavaliers'] };
  const g2 = { id: 10, sport: 'nba', status: 'inprogress', awayTeamId: 3, homeTeamId: 4, awayTeam: { key: 'PHI', name: '76ers' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, awayTeamScore: 80, homeTeamScore: 70, period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0 };
  const rec2 = { at: Date.now(), sport: 'nba', kind: 'live', label: 'PHI @ CLE', names: phiN, bar: 60, frac: 0.45, fracRaw: 0.45, live: { away: 78, home: 68, period: '3rd' },
    pred: { projected_points: { away: 116, home: 104 }, winner: { team: '76ers', win_probability: 66 }, period_points: [], team_stats: [], market_reads: [], player_props: [],
      team_picks: [{ market: 'Sixers Team Total', pick: 'Over 108.5', team: 'PHI', counts: 'score', confidence: 66, reason: 'r', against: 'a' }, { market: 'Cavs Total Points', pick: 'Over 60.5', team: 'CLE', counts: 'score', confidence: 66, reason: 'r', against: 'a' }] } };
  const six = S.trackPick(rec2.pred.team_picks[0], false, rec2, g2, []);
  S.cur.data = { names: phiN }; S.cur.sport = 'nba';
  check('NBA PHI @ CLE, 80-70: "Sixers Team Total" Over 108.5 (team PHI) is tracked ("80 so far…"), "Cavs Total Points" Over 60.5 (team CLE) shows ✓',
    !!six && /^80 so far/.test(six.txt) && S.pickState(rec2.pred.team_picks[1], g2) === 'won', [six && six.txt, S.pickState(rec2.pred.team_picks[1], g2)]);
  const prop = { player: 'Joel Embiid', team: 'PHI', market: 'Rebounds', line: 8.5, pick: 'over', confidence: 52, projection: 9, promoted: true, alt_line: 'Over-2.5', alt_confidence: 80 };
  const pr = S.trackPick(prop, true, rec2, { ...g2, kickoff: true }, []);
  check('a prop\'s safer line written with a glued minus ("Over-2.5") is Over 2.5 in the tracker: at 0 it is not won at once', !pr || !pr.done, pr && `${pr.txt} ${pr.done}`);
  S.auditPred(rec2, { stats: { gameBoxScore: { periods: [], teamBoxScores: [] }, playerBoxScores: [] }, extra: { pbp: {} }, flow: {} }, g2);
  const decided = noted(/Already-decided pick was shown/), cant = noted(/Pick the live tracker can't read/);
  check('…and the problem log says "Already-decided pick was shown" for the Cavs total again — never "can\'t read … not the score"', decided.length === 1 && /Cavs/.test(JSON.stringify(decided)) && !/not the score/.test(JSON.stringify(cant)), [decided.map(x => x.kind), JSON.stringify(cant).slice(0, 300)]);
}
done();
