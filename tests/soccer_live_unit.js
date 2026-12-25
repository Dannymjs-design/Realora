// Part 1 (the ATA @ LEC live bug): pre-game Under 3.5; three goals by 9'; the 2nd look said Over 4.5 at 75% (Claude 66%, track
// record +9) and "Safer: Over 3.5" at 95%; the match ended on three goals. Checks, without a browser:
//  1. "N more goals" is priced from a rate that allows for game state, the shape of a match, red cards and luck (goals above xG);
//  2. the track record can't lift any pick — 2nd looks and safer lines included — above what its projection supports;
//  3. a soccer pick that still needs a goal is never above 88%;
//  4. no chasing: the other side of an earlier pick needs a clear margin, the earlier pick stays in view, and the panel says so.
const { load, check, done } = require('./_script');
const names = { a: ['ATA', 'Atalanta'], h: ['LEC', 'Lecce'] };
const store = { settings: { totalsHigh: false, minConf: 60, learn: true, apiKey: 'test' },
  // a track record that wants to add about nine points to anything rated 65–69% (as it did on the night)
  'learn:soccer': { games: 40, calibV: 2, rec: {}, calib: { '65-69': { n: 60, hit: 49, sum: 60 * 66 }, '90+': { n: 40, hit: 40, sum: 40 * 93 } }, calibBy: {}, calibScript: {}, statErr: {}, playbook: [], risk: { misses: 0, yes: 0, partly: 0, no: 0 } } };
const S = load(['settings', 'watchHtml', 'soccerRest', 'stateMult', 'gameOpen', 'goalCurve', 'sideDist', 'trackPick', 'needsGoal', 'supportOf', 'calibrate', 'calibrateScriptAlts', 'priceCheck', 'flipCheck', 'pickSide', 'opposite', 'sorted', 'shownOf',
  'goalsModel', 'askClaude', 'leftOutHtml', 'againstHtml', 'earlierPlan', 'teamRow', 'cur', 'GOAL_CAP', 'FLIP_MIN', 'calShift', 'getLearn', 'READING_SYSTEM', 'PICKS_SYSTEM'], store,
  { claude: body => (/^You are a sharp/.test(body.system) ? { summary: 's', winner: { team: 'ATA', win_probability: 70, projected_score: 'ATA 3 - LEC 2' }, projected_points: { away: 3.4, home: 2.3 }, player_projections: [], poll_picks: [], key_factors: [], risks: [] } : { team_picks: [], player_props: [] }) });
const g = (min, a, h, more = {}) => ({ status: 'inprogress', period: min > 45 ? 2 : 1, timeRemainingMinutes: min, timeRemainingSeconds: 0, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, ...more });
const T = (market, pick, confidence, team = 'game', more = {}) => ({ market, pick, confidence, team, counts: 'score', reason: 'r', against: 'a', ...more });
const tot = r => r.ra + r.rh;

// ---- 1. the rate for the rest of the match
const base = S.soccerRest(1.5, 1.0, 0, 0, 0, 0, 1, 1 - 9 / 90), up2 = S.soccerRest(1.5, 1.0, 0, 0, 2, 0, 1, 1 - 9 / 90), up1 = S.soccerRest(1.5, 1.0, 0, 0, 2, 1, 1, 1 - 9 / 90);
check('a side two up slows right down: at 2-0 the leaders are expected to add about a seventh less than at 0-0 (17,417 matches; 18% before soccer\'s own clock)', up2.ra < base.ra * 0.88 && up2.ra > base.ra * 0.82, `${base.ra.toFixed(2)} → ${up2.ra.toFixed(2)}`);
check('…while the side behind pushes only a little', up2.rh > base.rh && up2.rh < base.rh * 1.06, `${base.rh.toFixed(2)} → ${up2.rh.toFixed(2)}`);
check('three goals in nine minutes do not raise what\'s expected from here (2-1 after 9\': at most the pre-match rate)', tot(up1) <= tot(base) * 1.02, `0-0: ${tot(base).toFixed(2)} more · 2-1: ${tot(up1).toFixed(2)} more`);
check('later minutes carry more goals: 45% of them by the half, so more than half of a match\'s goals are still to come', Math.abs(S.goalCurve(0.5) - 0.45) < 0.02 && S.soccerRest(1.5, 1, 0, 0, 0, 0, 1, 0.5).ra > 0.75);
const red = S.soccerRest(1.5, 1.0, 0, 0, 0, 0, 1, 0.8, { redA: 1 });
check('a red card: the side a player down scores about a quarter less, the other about a third more (0.68 / 1.22 before 1.70.5 — RED_CARD)', Math.abs(red.ra / S.soccerRest(1.5, 1, 0, 0, 0, 0, 1, 0.8).ra - 0.75) < 0.01 && Math.abs(red.rh / S.soccerRest(1.5, 1, 0, 0, 0, 0, 1, 0.8).rh - 1.3) < 0.01);
check('luck (1.63.13, gameOpen): early chances move the rate a little — 0.9 xG after 9 minutes under a tenth — goals beside the chances a third as much, bounded 0.75–1.5, nothing played since: no change', S.gameOpen(0.1, 0, 0.9) < 1.1 && S.gameOpen(0.1, 0, 0.9) > 1 && S.gameOpen(0.1, 2, 0.1) < S.gameOpen(0.1, 0, 2) && S.gameOpen(0.2, 9, 9) === 1.5 && S.gameOpen(5, 0, 0) === 0.75 && S.gameOpen(0, 3, 3) === 1 && Math.abs(S.gameOpen(0.3, 0.3, 0.3) - 1) < 1e-9, [S.gameOpen(0.1, 0, 0.9).toFixed(3), S.gameOpen(0.1, 2, 0.1).toFixed(3)].join(' '));
const p2 = dist => { let q = 0; for (const [x, px] of dist) if (x >= 2) q += px; return q; };
check('an unsure rate makes "two more goals" less certain than a fixed one (2.3 expected: about 60%, not 67%)', p2(S.sideDist('soccer', 2.3, 4)) < 0.61 && p2(S.sideDist('soccer', 2.3)) > 0.66, `${Math.round(100 * p2(S.sideDist('soccer', 2.3, 4)))}% vs ${Math.round(100 * p2(S.sideDist('soccer', 2.3)))}%`);

// ---- the script's own goals model, pre-game and at 2-1 after 15' (9' on the night: with soccer's own clock the numbers give Over 4.5 67% there
// — of 55 matches with two goals by 25' 69% saw two more —, which is a clear margin; the rule is tested where they don't)
const sched = (scores, home) => scores.map(([us, them], i) => ({ g: 100 + i, s: 2026, sc: `${Math.max(us, them)}-${Math.min(us, them)}`, o: us > them ? 'W' : us < them ? 'L' : 'D', opp: 50 + i, v: home(i) ? 'vs' : '@', d: 'x' }));
const ataGames = [[2, 1], [1, 1], [3, 0], [1, 2], [2, 0], [1, 1], [2, 2], [0, 1], [3, 1], [2, 1], [1, 0], [1, 2]], lecGames = [[0, 1], [1, 1], [1, 2], [0, 2], [2, 1], [1, 1], [0, 0], [1, 3], [1, 2], [2, 2], [0, 1], [1, 1]];
const dPre = { game: { id: 61698, sport: 'soccer', season: 2026, awayTeamId: 1, homeTeamId: 2, status: 'scheduled' }, teamIds: [1, 2], live: false, deep: {}, extra: {}, flow: { sched: { 1: sched(ataGames, i => i % 2 === 0), 2: sched(lecGames, i => i % 2 === 1) }, sums: {} } };
const mPre = S.goalsModel(dPre);
check('pre-game: the model gives each side\'s goals from its results against the league average, home and away', !!mPre && mPre.pre.a > 1.2 && mPre.pre.a < 1.7 && mPre.pre.h > 0.8 && mPre.pre.h < 1.2 && Math.abs(mPre.pre.hw + mPre.pre.dr + mPre.pre.aw - 1) < 0.01, mPre && `ATA ${mPre.pre.a.toFixed(2)} – LEC ${mPre.pre.h.toFixed(2)} · over 2.5 ${Math.round(mPre.pre.o25 * 100)}%`);
const tb = (xa, xh, ra = 0, rh = 0) => [{ teamId: 1, statValues: [{ label: 'goal', value: 2 }, { label: 'xG', value: xa }, { label: 'red', value: ra }, { label: 'sot', value: 3 }, { label: 'chance', value: 4 }, { label: 'pos', value: 55 }, { label: 'cor', value: 1 }] }, { teamId: 2, statValues: [{ label: 'goal', value: 1 }, { label: 'xG', value: xh }, { label: 'red', value: rh }, { label: 'sot', value: 1 }, { label: 'chance', value: 2 }, { label: 'pos', value: 45 }, { label: 'cor', value: 1 }] }];
const dLive = { ...dPre, live: true, game: { ...dPre.game, ...g(15, 2, 1) }, stats: { gameBoxScore: { teamBoxScores: tb(0.55, 0.12) } } };
const mLive = S.goalsModel(dLive).live;
check('2-1 after 15\': the model expects about the pre-match rate for what\'s left — nowhere near "three more"', mLive.rest[0] + mLive.rest[1] > 1.8 && mLive.rest[0] + mLive.rest[1] < 2.45, `+${mLive.rest[0].toFixed(2)} / +${mLive.rest[1].toFixed(2)} → final ${mLive.final.toFixed(2)}`);
check('…and flags the luck: 3 goals from 0.67 xG', mLive.lucky === true && Math.abs(mLive.ahead - 2.33) < 0.01, `${mLive.ahead.toFixed(2)} goals ahead of the chances`);
check('no xG in the live box: nothing is assumed about luck', S.goalsModel({ ...dLive, stats: { gameBoxScore: { teamBoxScores: [] } } }).live.lucky === false);

(async () => {
  // Claude reads the flurry as a 5.7-goal game; the blend with the model, and the luck guard, bring it back
  const { pred } = await S.askClaude('brief', '', '', 'ATA @ LEC 2-1', 'soccer', () => {}, [], { ...S.goalsModel(dLive), keys: ['ATA', 'LEC'] }, []);
  const ppT = pred.projected_points.away + pred.projected_points.home;
  check('the reading\'s 5.7 goals come down to the model\'s total when the goals are ahead of the chances', Math.abs(ppT - mLive.final) < 0.03 && pred.claude_points.away === 3.4 && pred.model_points.lucky === true, `${pred.claude_points.away + pred.claude_points.home} → ${ppT.toFixed(2)} (model ${mLive.final.toFixed(2)})`);
  check('…and no side is projected below what it already has', pred.projected_points.away >= 2 && pred.projected_points.home >= 1, pred.projected_points);

  // ---- the 2nd look, as it came back: Over 4.5 at 66% with "Safer: Over 3.5" at 95% — plus a 2nd look at a pre-game coin flip
  const live = () => ({ projected_points: { ...pred.projected_points }, team_picks: [
    T('Total Goals (live line)', 'Over 4.5', 66, 'game', { alt_pick: 'Over 3.5', alt_confidence: 95, projection: ppT }),
    T('Both Teams To Score', 'Yes', 97, 'game'),                                                   // both have scored: decided, left alone
    T('LEC Team Total (live line)', 'Over 1.5', 68, 'LEC', { rechecked: true }),                    // a 2nd look that needs a goal
    T('Moneyline (3-way)', 'ATA', 67, 'ATA', { rechecked: true }),                                  // ahead: needs no goal
    T('Asian Handicap', 'LEC +0.5', 52, 'LEC', { alt_pick: 'LEC +1.5', alt_confidence: 69, alt_auto: true })], // a safer line worked out by the script
    player_props: [{ player: 'Gianluca Scamacca', market: 'Anytime Goalscorer', line: '0.5', pick: 'over', projection: 0.9, confidence: 93, reason: 'r' },
      { player: 'Charles De Ketelaere', market: 'Shots on Target', line: '0.5', pick: 'over', projection: 2.2, confidence: 93, reason: 'r' }] });
  const game = g(15, 2, 1), rec = { sport: 'soccer', frac: 75 / 90, fracRaw: 75 / 90, names, live: { away: 2, home: 1 }, reds: [0, 0] };
  S.cur.liveTeamBox = tb(0.55, 0.12);
  const P = live(); rec.pred = P;
  const support = (t, isProp, alt) => S.supportOf(t, isProp, alt, rec, game, null), needs = (t, isProp, alt) => S.needsGoal({ ...t, promoted: !!alt }, isProp, rec, game, null);
  check('the track record would add about nine points to a 66% pick', Math.round(S.calShift(S.getLearn('soccer').calib, 66)) >= 8, S.calShift(S.getLearn('soccer').calib, 66).toFixed(1));
  S.calibrate(P, 'soccer', undefined, support); S.calibrateScriptAlts(P, 'soccer', undefined, support); S.priceCheck(P, 'soccer', support, needs);
  const [o45, btts, lec, ml, ah] = P.team_picks, [scam, dk] = P.player_props;
  // (1.84.18, R-011 of the remaster, his "Yes to all eight": the script no longer cuts Claude's number by the pick's own projection — it marks it)
  check('1. Over 4.5 at 2-1 after 9\': Claude\'s own 66%, not 75% — the record doesn\'t lift it past the script\'s price (62%), and since 1.84.18 nothing cuts it to that price either', o45.confidence === 66 && !o45.cut && o45.against_own == null, `${o45.cut ? o45.cut.from + '→' : ''}${o45.confidence}% (the script\'s price ${Math.round(support(o45, false, false))}%)`);
  check('2. …the track record did not lift it (Claude\'s 66% + 9 would be 75%)', o45.raw_confidence == null || o45.confidence <= 66);
  check('3. "Safer: Over 3.5" is 88% at most, not 95%', o45.alt_confidence <= 88 && o45.alt_confidence >= 75, o45.alt_confidence);
  check('2. a 2nd look that needs a goal (LEC Over 1.5) isn\'t lifted either: its own 68% (1.84.18: no longer cut to its price)', lec.confidence === 68 && !lec.cut && lec.confidence <= 88, `${lec.confidence}% (price ${Math.round(support(lec, false, false))}%)`);
  check('2. the script\'s own safer line (LEC +1.5) is held to what the projection supports', ah.alt_confidence <= Math.max(69, Math.round(support(ah, false, true))), `${ah.alt_confidence}% (price ${Math.round(support(ah, false, true))}%)`);
  check('3. a player to score: 88% at most; shots on target don\'t need a goal, so 93% stands', scam.confidence === 88 && scam.cut.why === 'goal' && dk.confidence >= 93, `${scam.confidence}% / ${dk.confidence}%`);
  check('3. a side already ahead needs no goal: its pick isn\'t capped by the goal rule', !ml.cut || ml.cut.why !== 'goal', ml.confidence);
  check('needs-a-goal, case by case', needs(o45, false, false) && needs(o45, false, true) && needs(lec, false, false) && !needs(ml, false, false) && !needs(T('Total Goals', 'Under 5.5', 80), false, false) && needs(T('Moneyline (3-way)', 'LEC', 20, 'LEC'), false, false) && needs(T('Moneyline (3-way)', 'Draw', 20), false, false) && !needs(T('Double Chance', 'ATA or Draw', 90, 'ATA'), false, false));
  const pre0 = { status: 'inprogress', period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, awayTeamId: 1, homeTeamId: 2 }, preRec = { sport: 'soccer', frac: 1, fracRaw: 1, names, live: null, pred: { projected_points: { away: 1.5, home: 1.0 } } };
  const early = { projected_points: preRec.pred.projected_points, team_picks: [T('Total Goals', 'Over 0.5', 94), T('Total Goals', 'Under 3.5', 92), T('Both Teams To Score', 'Yes', 91)], player_props: [] };
  S.priceCheck(early, 'soccer', (t, ip, alt) => S.supportOf(t, ip, alt, { ...preRec, pred: early }, pre0, null), (t, ip, alt) => S.needsGoal({ ...t, promoted: !!alt }, ip, { ...preRec, pred: early }, pre0, null));
  check('3. before kick-off too: Over 0.5 and both-teams-to-score are 88% at most; an Under needs no goal (and 92% on a 2.5-goal projection stays as Claude said it since 1.84.18 — it came down to its price)', early.team_picks[0].confidence === 88 && early.team_picks[2].confidence <= 88 && !early.team_picks[1].cut && early.team_picks[1].confidence === 92, early.team_picks.map(t => t.confidence).join(' / '));

  // ---- 4. no chasing
  const preShown = { at: 1, sport: 'soccer', names, frac: 1, fracRaw: 1, live: null, pred: { projected_points: { away: 1.5, home: 1.0 }, team_picks: [T('Total Goals', 'Under 3.5', 80), T('Moneyline (3-way)', 'ATA', 62, 'ATA'), T('LEC Team Total', 'Under 1.5', 78, 'LEC')], player_props: [{ player: 'Charles De Ketelaere', market: 'Shots on Target', line: '2.5', pick: 'under', projection: 1.1, confidence: 90 }] } };
  const went = S.flipCheck(P, [{ slot: 'pre', rec: preShown }], support, names, 'soccer');
  check('4. Over 4.5 is the other side of the pre-game Under 3.5 — and without a clear margin', !!o45.flip && o45.flip.clear === false && /Under 3\.5/.test(o45.flip.vs) && o45.flip.conf === 80, o45.flip);
  check('4. …its safer line Over 3.5 too (they can\'t both win), but that one clears the bar', !!o45.alt_flip && o45.alt_flip.clear === true && o45.alt_flip.sup >= S.FLIP_MIN, o45.alt_flip);
  check('4. LEC Over 1.5 against pre-game LEC Under 1.5: flagged; ATA to win agrees with the pre-game pick: not flagged', !!lec.flip && !ml.flip && !btts.flip);
  const shown = S.sorted(P.team_picks).show.map(t => (t.promoted ? `alt ${t.alt_pick}` : t.pick));
  check('4. Over 4.5 is not shown as a pick; the pre-game side stays', !shown.includes('Over 4.5') && went.some(h => /Under 3\.5/.test(h.t.pick)), shown.join(' | '));
  S.cur.game = game; S.cur.data = { ...rec, pred: P };
  const watch = S.watchHtml(P.team_picks, false, false).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  // 1.21: one row per bet — its safer line Over 3.5 is a row above, and it's the other side of a pick you may hold (whose row says so), so the watch list leaves it out
  check('4. …under the bar it is not repeated on the watch list (its safer line is a row above; the pick it goes against says so)', !/Over 4\.5/.test(watch), watch.slice(0, 260));
  S.settings.minConf = 55; // with a lower bar it would clear the bar — and is still left out, with the reason
  const leftOut = S.leftOutHtml(P.team_picks, false).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('4. …above the bar it is left out, and the panel says why', /No chasing/.test(leftOut) && /Over 4\.5 \d\d% — the other side of your pre-game pick Total Goals: Under 3\.5 \(80% then\)/.test(leftOut) && /short of the 65% a switch needs/.test(leftOut) && !S.sorted(P.team_picks).show.some(x => !x.promoted && x.pick === 'Over 4.5'), leftOut.slice(0, 260));
  S.settings.minConf = 60;
  const against = [{ what: 'pre-game', slot: 'pre', sport: 'soccer', names, frac: 1, fracRaw: 1, live: null, pred: { projected_points: preShown.pred.projected_points, team_picks: went.filter(h => !h.isProp).map(h => h.t), player_props: [] } }];
  const keptHtml = S.againstHtml({ against }, false), kept = keptHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const shownNow = S.sorted(P.team_picks).show, withNowHtml = S.againstHtml({ against, sport: 'soccer', names }, false, S.earlierPlan({ against, sport: 'soccer', names }, false, shownNow), shownNow), withNow = withNowHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  // 1.22: an earlier row shows its confidence as the plain % coloured by its grade band (80% is the B band: class g-b) — the letter
  // itself is never shown — and its live line is the tracker's own words ("Live: …") — no "% to hit now"
  const under80 = h => /Under 3\.5<\/b>[^%]*?<span class="g-b">80%<\/span>/.test(h) && !/class="gr"|\bB-/.test(h);
  check('4. …and the pre-game Under 3.5 (80%, coloured g-b, no letter) says the latest reading takes the other side (Over 3.5)', /Under 3\.5 80% · the latest reading takes the other side: Over 3\.5 \(\d\d%\)/.test(withNow) && under80(withNowHtml), withNow.slice(0, 260));
  check('4. the pre-game picks it disagrees with stay in view, tracked live in words (Under 3.5 with 3 goals in: room for 0 more), no % now', /Your pre-game picks this reading disagrees with · still tracked live/.test(kept) && /Under 3\.5 80% Live: 3 so far, room for 0 more/.test(kept) && under80(keptHtml) && !/% now|now ~?\d+%|when made/.test(kept), kept.slice(0, 230));
  const row = S.teamRow({ ...o45, promoted: true }).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('4. a switch that does clear the margin is shown with the disagreement spelled out', /Goes against your pre-game pick Total Goals: Under 3\.5 \(80% then\)/.test(row) && /Capped at 88%|Lowered from 95%/.test(row), row.slice(0, 300));
  // what counts as "the other side"
  const sd = (t, alt = false) => S.pickSide(t, false, alt, names, 'soccer'), opp = (x, y) => S.opposite(sd(x), sd(y));
  check('Under 3.5 then Over 2.5 can both win (three goals): not a switch; Over 2.5 then Under 2.5 is', !opp(T('Total Goals', 'Under 3.5', 80), T('Total Goals', 'Over 2.5', 70)) && opp(T('Total Goals', 'Over 2.5', 70), T('Total Goals (live line)', 'Under 2.5', 70)) && opp(T('Total Goals', 'Under 3.5', 80), T('Total Goals', 'Over 3.5', 70)));
  check('a team\'s total is its own market; a half is its own market; corners are their own market', !opp(T('Total Goals', 'Under 3.5', 80), T('LEC Team Total', 'Over 3.5', 60, 'LEC')) && !opp(T('Total Goals', 'Under 3.5', 80), T('1st Half Total Goals', 'Over 3.5', 60)) && !opp(T('Total Goals', 'Under 9.5', 80), { ...T('Total Corners', 'Over 9.5', 60), counts: 'corners' }));
  check('sides: ATA to win then LEC +0.5 is a switch; both teams to score Yes then No is a switch', opp(T('Moneyline (3-way)', 'ATA', 62, 'ATA'), T('Asian Handicap', 'LEC +0.5', 60, 'LEC')) && opp(T('Both Teams To Score', 'Yes', 60), T('Both Teams To Score', 'No', 60)) && !opp(T('Moneyline (3-way)', 'ATA', 62, 'ATA'), T('Spread', 'ATA -0.5', 60, 'ATA')));
  const props = { team_picks: [], player_props: [{ player: 'C. De Ketelaere', market: 'Shots on Target (live line)', line: '2.5', pick: 'over', projection: 2.6, confidence: 70 }] };
  S.flipCheck(props, [{ slot: 'pre', rec: preShown }], () => 55, names, 'soccer');
  check('props too: De Ketelaere Over 2.5 shots on target against his pre-game Under 2.5', !!props.player_props[0].flip && props.player_props[0].flip.clear === false && S.sorted(props.player_props).show.length === 0);
  check('Claude is told the rules: the soccer model, the 88% cap, and no chasing', /SCORING MODEL \(soccer\)/.test(S.READING_SYSTEM) && /never above 88%/.test(S.PICKS_SYSTEM));
  done();
})();
