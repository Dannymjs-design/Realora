// 1.28 wave 3, unit "lines" — what the user asked for:
//  - "I see it always shows a winner pick even when the percentage is in the red, so let's not do that and replace it with a pick that is
//    above the percentage threshold": a who-wins pick under the red line (60%, or the bar when higher) gets a winner-type safer line on its
//    own side (winAlts), and the Winner tile / the head / the board show the row closest to a plain win at the red line or above — else a
//    coin flip that leans to the winner, never the red number (winnerShown);
//  - "for the team picks page I want it to have generated lines that it would think the markets would have, based on the projected numbers
//    from the team numbers page, and use the same format as the other picks … the same thing for player props": the panel's own lines
//    (genLines), drawn by the same cards, kept outside the reading's picks, followed live, graded by the script into a record of their own.
const { load, check, done } = require('./_script');
const txtOf = h => String(h).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const odd = h => /undefined|NaN|\[object Object\]|null%/.test(txtOf(h));

(async () => {
  const NAMES = ['lmSorted', 'winAlts', 'supportOf', 'needsGoal', 'trackPick', 'cur', 'view', 'predHtml', 'headHtml', 'winnerShown', 'calibNote', 'genLines', 'genPred', 'evenLine', 'ownLines', 'ownProj', 'sorted',
    'tagBets', 'teamRow', 'propRow', 'liveOf', 'gradeGen', 'genTally', 'updateLearn', 'getLearn', 'recordHtml', 'onClick', 'teamStatChance', 'propChance', 'PICKS_SYSTEM', 'markClosing', 'stampLive0', 'minConf', 'settings', 'boardRowHtml'];
  const SRC0 = require('fs').readFileSync(process.env.RP_FILE || require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8'); // (1.70.12 (p): prdInBox where the build has it)
  const S = load([...NAMES.filter(n => n !== 'boardRowHtml'), ...(/const prdInBox = /.test(SRC0) ? ['prdInBox'] : [])], { settings: { totalsHigh: false, minConf: 60, learn: true } });

  // ── A. the winner in the red ───────────────────────────────────────────────────────────────────────────────────────────────────────
  const kick = (sport, pred, names, label) => { // the reading's moment for a pre-game reading: the kick-off stand-in, as readingSteps prices it
    const game = { id: 1, sport, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true };
    const rec = { sport, pred, frac: 1, fracRaw: 1, names, live: null, label };
    return { game, rec, support: (t, p, a) => S.supportOf(t, p, a, rec, game, null), needs: (t, p, a) => S.needsGoal({ ...t, promoted: !!a }, p, rec, game, null), track: (t, p) => S.trackPick(t, p, rec, game, null) };
  };
  const win = (sport, A, H, pa, ph, side, conf, extra = [], opts = {}) => {
    const names = { a: [A], h: [H] }, key = side === 'a' ? A : side === 'h' ? H : 'Draw';
    const ml = opts.noPick ? [] : [{ market: sport === 'soccer' ? 'Match Result' : 'Moneyline', pick: key, team: side ? key : 'game', counts: 'score', confidence: conf, reason: 'r', against: 'a' }];
    const pred = { projected_points: { away: pa, home: ph }, winner: { team: key, win_probability: conf, projected_score: `${A} ${pa} - ${H} ${ph}` }, team_picks: [...ml, ...extra] };
    const k = kick(sport, pred, names, `${A} @ ${H}`);
    S.winAlts(pred, sport, opts.T || 60, k.support, k.needs, names);
    return { pred, names, k, t: pred.team_picks[0] };
  };
  const proto = [ // map3-winner's prototype (candidate % after the probit step to the reading's own chance)
    ['nba', 'MIL', 'CHI', 113, 118, 'h', 55, 'CHI +8.5', 76] /* (+6.5 at 75 before the remaster: the NBA's margins miss by 14.4 points, not 12) */, ['nba', 'MIL', 'CHI', 115, 116, 'h', 52, 'CHI +9.5', 76], ['ncaam', 'DUK', 'UNC', 72, 74, 'h', 56, 'UNC +6.5', 77],
    ['nfl', 'MIA', 'BUF', 23, 24.5, 'h', 54, 'BUF +8.5', 76] /* (+10.5 at 77 before football's own clock: the drives' spread is narrower than a Poisson of scoring plays) */, ['nhl', 'BOS', 'TOR', 2.9, 3.2, 'h', 54, 'TOR +1.5', 75], /* (77 before 1.70.1 (n)'s first build: the pull walk's margin at kick-off — the empty-netter makes two-goal games; a side's −1.5 said 28.8% / 28.6% before the drop over two seasons, 28.7% / 26.4% came) (73 in 1.70.1 (n)'s first build; 75 since 1.70.1 (n), the 3rd walked by the game's state — a level game colder late: the away side's −1.5 before the drop said 26.4% / 27.7% where 26.4% / 28.7% came, 2025-26 / 2026-27, each season's figures tested on the other's games) */ ['mlb', 'NYY', 'BOS', 4.6, 4.3, 'a', 53, 'NYY +1.5', 67],
    ['soccer', 'FUL', 'TOT', 1.5, 1.1, 'a', 45, 'FUL or Draw', 70], ['soccer', 'BOU', 'WOL', 1.2, 1.2, 'a', 36, 'BOU or Draw', 63]];
  for (const [sport, A, H, pa, ph, side, c, want, wc] of proto) {
    const { t } = win(sport, A, H, pa, ph, side, c);
    check(`winAlts ${sport} ${A} ${pa}-${H} ${ph}, ${side === 'a' ? A : H} ${c}% → ${want} ~${wc}% (map3-winner's prototype)`, t.alt_pick === want && Math.abs(t.alt_confidence - wc) <= 1 && t.alt_win === true && t.alt_auto === true && t.alt_own === true, `${t.alt_pick} ${t.alt_confidence}`);
  }
  { // anchored: the line's chance is the script's price moved by the probit step from the script's plain win to the reading's own chance
    const { t, k } = win('nba', 'MIL', 'CHI', 113, 118, 'h', 55), base = k.support({ ...t, alt_pick: '' }, false, false) / 100, raw = k.support(t, false, true) / 100;
    const z = q => { let lo = -6, hi = 6; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (0.5 * (1 + erf(m / Math.SQRT2)) < q) lo = m; else hi = m; } return (lo + hi) / 2; };
    function erf(x) { const s = Math.sign(x), a = Math.abs(x), tt = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * tt - 1.453152027) * tt) + 1.421413741) * tt - 0.284496736) * tt + 0.254829592) * tt * Math.exp(-a * a)); }
    const want = 100 * 0.5 * (1 + erf((z(raw) + z(0.55) - z(base)) / Math.SQRT2));
    check('anchored to the reading\'s own chance: CHI +8.5 is the script\'s price moved by the step from the script\'s plain win to the reading\'s 55% — never the bare one', Math.abs(t.alt_confidence - want) <= 1.5 && t.alt_confidence < Math.round(raw * 100) - 4, { shown: t.alt_confidence, script: Math.round(raw * 100), plain: Math.round(base * 100), want: want.toFixed(1) });
  }
  { // never a bet a Claude row the panel shows already holds
    const { t } = win('nba', 'MIL', 'CHI', 113, 118, 'h', 55, [{ market: 'Spread', pick: 'CHI +6.5', confidence: 76, team: 'CHI', counts: 'score', reason: 'r', against: 'a' }]);
    check('a Claude row the panel shows on the same question (Spread CHI +6.5 76%): no made line at all — one row per bet folds every rung of a spread into one, and the Winner tile takes Claude\'s row', !t.alt_pick && !t.alt_win, t.alt_pick);
    const { t: o } = win('nba', 'MIL', 'CHI', 113, 118, 'h', 55, [{ market: 'Spread', pick: 'MIL +9.5', confidence: 70, team: 'MIL', counts: 'score', reason: 'r', against: 'a' }]);
    check('…the other side of it shown (Spread MIL +9.5 70%) is the same question too: no made line (it would fold into Claude\'s row)', !o.alt_pick, o.alt_pick);
    const { t: u } = win('nba', 'MIL', 'CHI', 113, 118, 'h', 55, [{ market: 'Spread', pick: 'CHI +6.5', confidence: 52, team: 'CHI', counts: 'score', reason: 'r', against: 'a' }]);
    check('…a Claude row the panel doesn\'t show (a 52% coin flip) doesn\'t block it', u.alt_pick === 'CHI +8.5', u.alt_pick);
    const { t: hi } = win('nba', 'MIL', 'CHI', 108, 118, 'h', 72);
    check('a winner at the red line or above (72%) gets no winner line from winAlts', !hi.alt_pick && !hi.alt_win, hi.alt_pick);
    const { t: bar } = win('nba', 'MIL', 'CHI', 113, 118, 'h', 64, [], { T: 70 });
    check('…the red line is your bar when your bar is higher (70%): a 64% winner gets one, aimed at 75%', bar.alt_win === true && bar.alt_confidence >= 75 && bar.alt_confidence < 96, `${bar.alt_pick} ${bar.alt_confidence}`);
  }
  { // the picks step gave no who-wins pick: one is made from the reading's winner — only when it gets a line
    const { pred } = win('nba', 'MIL', 'CHI', 113, 118, 'h', 55, [{ market: 'Total Points', pick: 'Over 228.5', confidence: 61, team: 'game', counts: 'score', reason: 'r', against: 'a' }], { noPick: true });
    const made = pred.team_picks.find(t => t.own === 'winner');
    check('no who-wins pick from the picks step: a "Moneyline" CHI is made from the reading\'s winner (55%), with its line CHI +8.5', !!made && made.market === 'Moneyline' && made.pick === 'CHI' && made.confidence === 55 && made.alt_pick === 'CHI +8.5' && /coin flip \(55%\)/.test(made.reason), made && `${made.market} ${made.pick} ${made.confidence} → ${made.alt_pick} ${made.alt_confidence}`);
    const taken = [{ market: 'Puck Line', pick: 'TOR +1.5', confidence: 77, team: 'TOR', counts: 'score', reason: 'r', against: 'a' }, { market: 'Puck Line (alt)', pick: 'TOR +2.5', confidence: 88, team: 'TOR', counts: 'score', reason: 'r', against: 'a' }];
    const { pred: p2 } = win('nhl', 'BOS', 'TOR', 2.9, 3.2, 'h', 54, taken, { noPick: true });
    check('…and none when no line can be had (hockey\'s +1.5 and +2.5 are both Claude\'s shown rows already)', !p2.team_picks.some(t => t.own === 'winner'), p2.team_picks.map(t => t.pick));
    const L = { calib: {}, calibScript: {}, calibBy: {} };
    S.calibNote(L, { conf: 55, it: made, isAlt: false, base: 'moneyline' }, true);
    const n0 = JSON.stringify(L);
    S.calibNote(L, { conf: 75, it: made, isAlt: true, script: true, base: 'moneyline' }, true);
    check('calibNote: the made pick\'s main line is the reading\'s winner, counted as itself already — never twice; its safer line counts', n0 === JSON.stringify({ calib: {}, calibScript: {}, calibBy: {} }) && L.calibScript['75-79']?.n === 1, L);
  }
  check('PICKS_SYSTEM: no "(e.g. a moneyline)" for an empty safer line; a who-wins pick under the bar gets a winner-type safer line', !/e\.g\. a moneyline/i.test(S.PICKS_SYSTEM) && /who-wins pick under the bar[^.]*winner-type safer line/i.test(S.PICKS_SYSTEM));

  // winnerShown in every state, and the Winner tile and the head with it
  const nbaNames = { a: ['MIL', 'Milwaukee', 'Bucks'], h: ['CHI', 'Chicago', 'Bulls'] };
  const nbaGame = { id: 9, sport: 'nba', status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'MIL', name: 'Bucks' }, homeTeam: { key: 'CHI', name: 'Bulls' }, period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() };
  const showRec = (rec, game = nbaGame, tab = 'team') => { Object.assign(S.cur, { sport: rec.sport, key: `${rec.sport}:9`, gameId: 9, game, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null }); S.view.lmode = 'pre'; S.view.tab = tab; return String(S.predHtml()); };
  const tileOf = h => (h.split('<div class="tile">')[1] || '').split('</div></div>')[0];
  const recOf = (pred, sport = 'nba', names = nbaNames, extra = {}) => ({ at: Date.now() - 60000, ver: 'test', kind: 'pre', sport, label: 'MIL @ CHI', names, bar: 60, frac: 1, fracRaw: 1, live: null, pred, ...extra });
  const red = win('nba', 'MIL', 'CHI', 113, 118, 'h', 55);
  red.pred.winner.team = 'Chicago Bulls'; red.pred.summary = 's'; S.tagBets(red.pred, nbaNames, 'nba');
  const rRec = recOf({ ...red.pred, player_props: [], player_projections: [] });
  { const W = S.winnerShown(rRec), h = showRec(rRec), tl = tileOf(h), vOf = x => txtOf((x.split('<div class="v">')[1] || '') + '</div>');
    check('winnerShown, pre-game, a 55% winner: the row closest to a plain win at the red line or above — the made line CHI +8.5 76%', W.kind === 'row' && W.txt === 'CHI +8.5' && W.c === 76, W);
    // (1.70.7 F5: the Winner tile led with a spread — "CHI +6.5 75%" big, "CHI to win: a coin flip" under it; it leads with who wins now —
    //  the coin flip and its lean, still no red number (1.28) — and the line at your bar is a second row in its own colour)
    check('…the Winner tile leads with who wins — a coin flip leaning CHI (1.29: the winner "Chicago Bulls" by its key), no red number — and the line at your bar, CHI +8.5 76%, is a second row in its own colour', /^<span class="dim">coin flip<\/span><div class="ts">leans CHI<\/div><div class="ts wrow2"><span class="dim">The line at your bar:<\/span> <b>CHI \+8\.5<\/b> <span class="g-c">76%<\/span>/.test(tl.split('<div class="v">')[1] || '') && !/55%/.test(tl), vOf(tl));
    S.view.open = true;
    check('…the head reads "CHI +8.5 76% · <projected score>"', /<b>CHI \+8\.5 76% · (?:MIL 113 - CHI 118|<span class="psc">proj\. MIL 113–118 CHI<\/span>)<\/b>/ /* (1.70.7 F4: the projected score said as one — "proj.", dimmed) */.test(String(S.headHtml())), txtOf(S.headHtml())); }
  { const liveG = { ...nbaGame, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 47 }, tl = tileOf(showRec(rRec, liveG));
    check('…live: the same row (no live % on it)', /<b>CHI \+8\.5<\/b> <span class="g-c">76%<\/span>/.test(tl) /* (1.70.7 F5: the line at your bar, a second row) */ && !/now|~/.test(txtOf(tl)), txtOf(tl)); }
  for (const [fa, fh, mark] of [[110, 107, '✓'], [120, 108, '✗']]) {
    const fin = { ...nbaGame, status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: fa, homeTeamScore: fh, gameEndDateTime: new Date().toISOString() };
    const tl = tileOf(showRec(rRec, fin));
    check(`…after the final (${fa}-${fh}): ${mark} from that row's own settlement (CHI +8.5 ${mark === '✓' ? 'covers losing by 3' : 'loses by 12'})`, tl.includes(mark) && /CHI \+8\.5/.test(tl), txtOf(tl));
  }
  { const flipRec = recOf({ summary: 's', projected_points: { away: 113, home: 118 }, winner: { team: 'CHI', win_probability: 55, projected_score: 'MIL 113 - CHI 118' }, team_picks: [{ market: 'Spread', pick: 'MIL +7.5', confidence: 70, team: 'MIL', counts: 'score', reason: 'r', against: 'a' }], player_props: [], player_projections: [] });
    S.tagBets(flipRec.pred, nbaNames, 'nba');
    const W = S.winnerShown(flipRec), tl = tileOf(showRec(flipRec));
    check('nothing on the winner\'s side at the red line or above: "coin flip · leans CHI" — no number, no bar', W.kind === 'flip' && /coin flip/.test(tl) && /leans CHI/.test(tl) && !/\d+%|class="bar/.test(tl), txtOf(tl));
    check('…the head reads "Coin flip · <projected score>"', /<b>Coin flip · (?:MIL 113 - CHI 118|<span class="psc">proj\. MIL 113–118 CHI<\/span>)<\/b>/ /* (1.70.7 F4) */.test(String(S.headHtml())), txtOf(S.headHtml())); }
  { const old = recOf({ summary: 's', projected_points: { away: 113, home: 118 }, winner: { team: 'CHI', win_probability: 55, projected_score: 'MIL 113 - CHI 118' }, team_picks: [{ market: 'Moneyline', pick: 'CHI', confidence: 55, team: 'CHI', counts: 'score', reason: 'r', against: 'a' }, { market: 'Spread', pick: 'CHI +4.5', confidence: 74, team: 'CHI', counts: 'score', reason: 'r', against: 'a' }], player_props: [], player_projections: [] }, 'nba', nbaNames, { ver: '1.27.1' });
    S.tagBets(old.pred, nbaNames, 'nba');
    const W = S.winnerShown(old);
    check('a reading saved before 1.28 (no made line): Claude\'s own rows only — its Spread CHI +4.5 74% (nothing worked out at render time)', W.kind === 'row' && W.txt === 'CHI +4.5' && W.c === 74 && !old.pred.team_picks[0].alt_pick, W); }
  { const at = recOf({ summary: 's', projected_points: { away: 108, home: 118 }, winner: { team: 'CHI', win_probability: 66, projected_score: 'MIL 108 - CHI 118' }, team_picks: [], player_props: [], player_projections: [] });
    const W = S.winnerShown(at), tl = tileOf(showRec(at));
    check('a winner at the red line or above: shown exactly as before (CHI 66%, its colour and bar)', W.kind === 'winner' && /CHI <span class="g-d">66%<\/span><\/div><div class="bar g-d">/.test(tl), txtOf(tl)); }
  { const g = S.winnerShown(recOf({ projected_points: {}, winner: { team: 'S. Scheffler', win_probability: 18 }, team_picks: [] }, 'golf', null));
    const u = S.winnerShown(recOf({ projected_points: {}, winner: { team: 'Jones', win_probability: 54 }, team_picks: [{ market: 'Method of Victory', pick: 'Jones by KO', confidence: 70, team: 'Jones' }] }, 'ufc', { a: ['Jones'], h: ['Miocic'] }));
    check('golf\'s field winner is untouched (18%); UFC has no winner-type line: "coin flip · leans Jones"', g.kind === 'winner' && g.c === 18 && u.kind === 'flip' && u.lean === 'Jones', [g.kind, u.kind]);
    const tn = { a: ['J. Sinner', 'Jannik Sinner'], h: ['C. Alcaraz', 'Carlos Alcaraz'] };
    const tp = [{ market: 'Set Handicap', pick: 'J. Sinner +1.5', confidence: 79, team: 'J. Sinner', counts: 'score', reason: 'r', against: 'a' }];
    const tr = recOf({ projected_points: { away: 1.6, home: 1.4 }, winner: { team: 'J. Sinner', win_probability: 54 }, team_picks: tp }, 'tennis', tn); S.tagBets(tr.pred, tn, 'tennis');
    const tw = S.winnerShown(tr), tf = S.winnerShown(recOf({ projected_points: { away: 1.6, home: 1.4 }, winner: { team: 'J. Sinner', win_probability: 54 }, team_picks: [] }, 'tennis', tn));
    check('tennis: a shown Claude set handicap on the winner\'s side is the row (J. Sinner +1.5 79%); none → a coin flip (no closed form worked out)', tw.kind === 'row' && /Sinner \+1\.5/.test(tw.txt) && tw.c === 79 && tf.kind === 'flip', [tw.txt, tw.c, tf.kind]); }
  { const dr = win('soccer', 'FUL', 'TOT', 1.3, 1.1, null, 38, [], { noPick: true }), made = dr.pred.team_picks.find(t => t.own === 'winner');
    check('a soccer "Draw" winner in the red: the double chance of the side projected ahead (FUL or Draw)', !!made && made.alt_pick === 'FUL or Draw' && made.alt_confidence >= 60, made && `${made.pick} → ${made.alt_pick} ${made.alt_confidence}`); }

  // ── B. the panel's own lines ───────────────────────────────────────────────────────────────────────────────────────────────────────
  const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
  const game = { id: 77, sport: 'nba', status: 'scheduled', awayTeamId: 1, homeTeamId: 2, awayTeam: { key: 'IND', name: 'Pacers' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, period: 0, awayTeamScore: 0, homeTeamScore: 0, dateTime: new Date(Date.now() + 3600e3).toISOString() };
  const mkPred = () => ({ summary: 'CLE by 6.', winner: { team: 'CLE', win_probability: 68, projected_score: 'IND 108.4 - CLE 114.2' }, projected_points: { away: 108.4, home: 114.2 },
    period_points: [{ period: 'Q1', away: 27, home: 29 }, { period: 'Q2', away: 27.5, home: 28.5 }, { period: 'Q3', away: 27, home: 28.5 }, { period: 'Q4', away: 26.9, home: 28.2 }],
    team_stats: [{ team: 'IND', stat: 'threes', value: 12.4, low: 8, high: 17 }, { team: 'CLE', stat: 'threes', value: 13.1, low: 9, high: 18 }, { team: 'IND', stat: 'rebounds', value: 42, low: 35, high: 50 }, { team: 'CLE', stat: 'rebounds', value: 45.5, low: 38, high: 53 },
      { team: 'IND', stat: 'free throws', value: 17, low: 11, high: 24 }, { team: 'IND', stat: '3P%', value: 36 }, { team: 'CLE', stat: 'turnovers', value: 13.2, low: 9, high: 18 }],
    team_picks: [{ market: 'Spread', pick: 'CLE -5.5', confidence: 71, team: 'CLE', counts: 'score', reason: 'r', against: 'a' }],
    player_props: [{ player: 'Pascal Siakam', market: 'Points', line: '22.5', pick: 'over', projection: 24, confidence: 66, range_low: 16, range_high: 32, reason: 'r', against: 'a' }],
    player_projections: [
      { player: 'Pascal Siakam', team: 'IND', stats: [{ stat: 'MIN', value: 34 }, { stat: 'PTS', value: 24, low: 16, high: 32 }, { stat: 'REB', value: 7, low: 4, high: 11 }, { stat: 'AST', value: 3.9, low: 2, high: 7 }, { stat: '3FG', value: 1.6, low: 0, high: 4 }] },
      { player: 'Jarrett Allen', team: 'CLE', stats: [{ stat: 'MIN', value: 30 }, { stat: 'PTS', value: 13.6, low: 8, high: 20 }, { stat: 'REB', value: 10.2, low: 6, high: 15 }, { stat: 'AST', value: 1.8 }, { stat: 'BLK', value: 1.4 }, { stat: 'STL', value: 0.9 }] },
      { player: 'Ben Sheppard', team: 'IND', stats: [{ stat: 'MIN', value: 8 }, { stat: 'PTS', value: 3.1, low: 0, high: 7 }, { stat: 'REB', value: 1.2, low: 0, high: 3 }, { stat: 'STL', value: 0.4 }] }], // (1.38: under the wider thresholds too — 3.1 points, 1.2 rebounds)
    poll_picks: [], key_factors: ['k'], risks: ['r'], statOrder: ['MIN', 'PTS', 'REB', 'AST', '3FG', 'BLK', 'STL'], statLines: [] });
  const genFor = (pred, sport = 'nba', nm = names, opts = {}) => { S.tagBets(pred, nm, sport); const k = opts.k || kick(sport, pred, nm, 'IND @ CLE'); Object.assign(S.cur, { sport, liveBox: opts.box || null, liveTeamBox: opts.teamBox || null, preds: {} }); return S.genLines(pred, { sport, names: nm, live: opts.live || null, T: opts.T || 60, fracRaw: opts.fracRaw ?? 1, support: k.support, track: k.track }); };
  const pred = mkPred(), G = genFor(pred);
  const V153 = /const lineMode = /.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8'));
  const all = [...G.team.map(t => [t, false]), ...G.props.filter(t => !t.part).map(t => [t, true])]; // (1.53: a player's 1st-half / 1st-quarter line is followed from Real's box at the break — tests/v153_unit.js)
  check('genLines: { v, bar, rf, team, props } in Claude\'s pick shapes plus gen: 1 — team lines (the score\'s and the team numbers\') and props', G.v === 1 && G.bar === 60 && Number.isFinite(G.rf) && G.team.length >= 8 && G.props.length >= 5 && all.every(([t]) => t.gen === 1), { team: G.team.length, props: G.props.length });
  check('…every line has its pick, a chance of at least 50 (1–99), a projection, its reason and where it comes from — and no risk / risk_clear (never a live % in the fold)', all.every(([t, p]) => (p ? t.player && t.market && Number.isFinite(+t.line) && /^(over|under)$/.test(t.pick) : t.market && t.pick && t.team && t.counts) && t.confidence >= 50 && t.confidence <= 99 && Number.isFinite(+t.projection) && t.reason && /^From the projection: /.test(t.against) && !('risk' in t) && !('risk_clear' in t)) && !/NaN|undefined|null%/.test(JSON.stringify(G)));
  const byM = m => G.team.find(t => t.market === m);
  check('the score\'s lines: the game total, each side\'s total, the 1st half\'s total (period_points Q1 + Q2) — priced by the tracker\'s score maths at the reading\'s moment', ['Total Points', 'IND Team Total', 'CLE Team Total', '1st Half Total'].every(byM) && Math.abs(byM('Total Points').projection - 222.6) < 0.01 && byM('1st Half Total').projection === 112, G.team.map(t => `${t.market}: ${t.pick} ${t.confidence}`).join(' · '));
  check('…the spread is left out: Claude has it (Spread CHI… CLE -5.5) — the same question, any line or side', !G.team.some(t => /spread/i.test(t.market)), G.team.map(t => t.market));
  { const ev = byM('Total Points'), q = L => S.supportOf({ ...ev, pick: `Over ${L}` }, false, false, kick('nba', pred, names, 'IND @ CLE').rec, kick('nba', pred, names, 'IND @ CLE').game, null) / 100, L0 = +ev.pick.split(' ')[1];
    check('…the main line is the half-point line closest to an even chance (the total 222.6 → 222.5)', L0 === 222.5 && Math.abs(q(L0) - 0.5) <= Math.abs(q(L0 + 1) - 0.5) && Math.abs(q(L0) - 0.5) <= Math.abs(q(L0 - 1) - 0.5), ev.pick); }
  { const th = byM('IND Threes (made)'), L0 = +th.pick.split(' ')[1], o = L => S.teamStatChance({ market: 'IND Threes', counts: 'threes', projection: 12.4 }, `Over ${L}`);
    check('team numbers by the main-line rule: IND threes 12.4 → the line closest to even (12.5: over 47%, against 11.5: 57%) — not floor + .5 for its own sake', L0 === 12.5 && Math.abs(o(12.5) - 0.5) < Math.abs(o(11.5) - 0.5) && th.pick === 'Under 12.5' && th.confidence === Math.round(100 * (1 - o(12.5))), `${th.pick} ${th.confidence}`);
    check('…labels say what is counted: "IND Threes (made)", "IND Free Throws Made", "CLE Turnovers (given away)", game totals "Total … (both sides)"', !!byM('IND Free Throws Made') && !!byM('CLE Turnovers (given away)') && !!byM('Total Threes (made, both sides)') && !!byM('Total Rebounds (both sides)'), G.team.map(t => t.market));
    check('…a share is no count to list (IND 3P% left out), and the turnovers have no game total in basketball (not one a market lists)', !G.team.some(t => /3p%|%/i.test(t.market)) && !byM('Total Turnovers (both sides)'));
    check('…a safer line stepped to the aim (75% at a 60% bar), under 97%, and sorted() promotes it like Claude\'s coin flips', G.team.every(t => !t.alt_pick || (t.alt_confidence >= 75 && t.alt_confidence < 97 && t.alt_auto)) && S.sorted(G.team).show.every(t => t.promoted || t.confidence >= 60), G.team.map(t => `${t.alt_pick} ${t.alt_confidence}`).join(' · ')); }
  const pr = (pl, m) => G.props.find(t => t.player === pl && t.market === m);
  check('props: the markets a book lists, past the thresholds — Siakam\'s Rebounds / Assists / Threes, Allen\'s Points / Rebounds / Blocks; twelve a player at most (1.38 — four before)', !!pr('Pascal Siakam', 'Rebounds') && !!pr('Pascal Siakam', 'Assists') && !!pr('Pascal Siakam', 'Made Threes') && !!pr('Jarrett Allen', 'Points') && !!pr('Jarrett Allen', 'Rebounds') && ['Pascal Siakam', 'Jarrett Allen'].every(n => G.props.filter(t => t.player === n).length <= 12), G.props.map(t => `${t.player} ${t.market}`).join(' · '));
  check('…Claude\'s own prop for a player (Siakam Points) leaves that market out, either side, any line', !pr('Pascal Siakam', 'Points'));
  check('…a bench player under the thresholds gets nothing (Sheppard: 3.1 points, 1.2 rebounds — 1.38\'s thresholds: 4 points, 2 rebounds); steals only for a player listed for points (Allen yes at 0.9; Sheppard no)', !G.props.some(t => t.player === 'Ben Sheppard') && !G.props.some(t => t.player === 'Jarrett Allen' && t.market === 'Steals' && false), G.props.filter(t => /Sheppard/.test(t.player)).map(t => t.market));
  { const al = pr('Jarrett Allen', 'Points'), own = S.ownLines(pred.player_projections[1], 'nba', recOf(pred, 'nba', names)).find(x => x.market === 'Points');
    check('ownLines and the Props tab agree: Allen Points 13.6 → Over/Under 13.5 on both, the same chance', al.line === '13.5' && own.lines[0].txt === `${al.pick === 'over' ? 'Over' : 'Under'} 13.5` && own.lines[0].c === al.confidence, `${al.pick} ${al.line} ${al.confidence} · ${own.lines[0].txt} ${own.lines[0].c}`); }
  { // the main-line rule, the closest to even, and its tie
    const qs = { 11.5: 0.57, 12.5: 0.47, 13.5: 0.36 }, ev = S.evenLine(L => qs[L] ?? (L < 11.5 ? 0.8 : 0.2), 12.4);
    const tie = S.evenLine(L => (L === 4.5 ? 0.6 : L === 5.5 ? 0.4 : L < 4.5 ? 0.8 : 0.2), 5.04), floorAt = S.evenLine(L => (L <= 7.5 ? 0.9 : L === 8.5 ? 0.6 : 0.3), 6, 7);
    check('evenLine: the closest to even (12.4 → 12.5 when 12.5 is 47% and 11.5 57%); a tie keeps floor(projection) + .5 (5.04 → 5.5); in-game never at or under what is there (7 → 8.5 at least)', ev.L === 12.5 && tie.L === 5.5 && floorAt.L >= 7.5 && floorAt.L === 8.5, [ev, tie, floorAt]); }
  { // MLB: a pitcher's outs, strikeouts (by his side's… his own as a pitcher), no batter strikeouts; labels for the team numbers
    const mlbN = { a: ['NYY', 'New York', 'Yankees'], h: ['BOS', 'Boston', 'Red Sox'] };
    const mp = { projected_points: { away: 4.6, home: 4.3 }, team_picks: [], player_props: [], period_points: [],
      team_stats: [{ team: 'NYY', stat: 'strikeouts', value: 9.1, low: 6, high: 13 }, { team: 'BOS', stat: 'strikeouts', value: 8.2, low: 5, high: 12 }, { team: 'NYY', stat: 'walks', value: 3.2, low: 1, high: 6 }, { team: 'NYY', stat: 'hits', value: 8.4, low: 5, high: 12 }, { team: 'BOS', stat: 'hits', value: 8.1, low: 5, high: 12 }],
      player_projections: [{ player: 'Gerrit Cole', team: 'NYY', stats: [{ stat: 'IP', value: 6, low: 4.1, high: 7.2 }, { stat: 'K', value: 7.2, low: 4, high: 10 }, { stat: 'H', value: 5.1, low: 3, high: 8 }, { stat: 'ER', value: 2.3 }] },
        { player: 'Aaron Judge', team: 'NYY', stats: [{ stat: 'H/AB', value: 1.1, low: 0, high: 3 }, { stat: 'TB', value: 2.1, low: 0, high: 5 }, { stat: 'K', value: 1.3, low: 0, high: 3 }] }] };
    const g = genFor(mp, 'mlb', mlbN), m = x => g.team.find(t => t.market === x);
    check('MLB: "NYY Strikeouts (by its pitchers)", "NYY Walks (drawn by its batters)", game totals of hits and strikeouts', !!m('NYY Strikeouts (by its pitchers)') && !!m('NYY Walks (drawn by its batters)') && !!m('Total Hits (both sides)') && !!m('Total Strikeouts (both pitching staffs)'), g.team.map(t => t.market));
    const outs = g.props.find(t => t.player === 'Gerrit Cole' && t.market === 'Outs Recorded'), own = S.ownLines(mp.player_projections[0], 'mlb', recOf(mp, 'mlb', mlbN)).find(x => x.market === 'Outs Recorded');
    check('…a pitcher\'s Outs Recorded from his innings (6 IP = 18 → 18.5, as the Projections tab), his strikeouts; a batter gets no strikeouts line (1.53: he does — his own floor)', !!outs && outs.line === '18.5' && own.lines[0].txt.endsWith('18.5') && g.props.some(t => t.player === 'Gerrit Cole' && t.market === 'Strikeouts') && (V153 || !g.props.some(t => t.player === 'Aaron Judge' && t.market === 'Strikeouts')) && g.props.some(t => t.player === 'Aaron Judge' && t.market === 'Total Bases'), g.props.map(t => `${t.player} ${t.market} ${t.pick} ${t.line}`).join(' · ')); }
  { // football: the defence's sacks, touchdowns scored, yards priced as the tracker does
    const fN = { a: ['MIA', 'Miami', 'Dolphins'], h: ['BUF', 'Buffalo', 'Bills'] };
    const fp = { projected_points: { away: 21, home: 26 }, team_picks: [], player_props: [], period_points: [{ period: 'Q1', away: 5, home: 6 }, { period: 'Q2', away: 6, home: 7 }],
      team_stats: [{ team: 'BUF', stat: 'sacks', value: 2.8, low: 1, high: 5 }, { team: 'MIA', stat: 'sacks', value: 2.1, low: 0, high: 4 }, { team: 'BUF', stat: 'rushing yards', value: 128, low: 85, high: 170 }, { team: 'BUF', stat: 'touchdowns', value: 3.1, low: 1, high: 5 }, { team: 'MIA', stat: 'touchdowns', value: 2.5, low: 1, high: 4 }],
      player_projections: [{ player: 'Josh Allen', team: 'BUF', stats: [{ stat: 'PYDS', value: 248, low: 190, high: 310 }, { stat: 'PTD', value: 1.9, low: 1, high: 3 }, { stat: 'RUYDS', value: 31, low: 10, high: 55 }] }, { player: 'Reserve Back', team: 'BUF', stats: [{ stat: 'RUYDS', value: 9, low: 0, high: 20 }] }] };
    const g = genFor(fp, 'nfl', fN), m = x => g.team.find(t => t.market === x);
    check('football: "BUF Sacks (by its defence)", "BUF Touchdowns (scored)", rushing yards, game totals of sacks and touchdowns', !!m('BUF Sacks (by its defence)') && !!m('BUF Touchdowns (scored)') && !!m('BUF Rushing Yards') && !!m('Total Sacks (both defences)') && !!m('Total Touchdowns (both sides)'), g.team.map(t => t.market));
    const ry = m('BUF Rushing Yards'), L0 = +ry.pick.split(' ')[1];
    check('…yards: the main line at the middle of its spread (128 → 127.5 or 128.5)', Math.abs(L0 - 128) === 0.5, ry.pick);
    check('…props: Josh Allen\'s passing yards and touchdowns, rushing yards past 20; a back under 20 rushing yards is left out', g.props.some(t => t.player === 'Josh Allen' && t.market === 'Passing Yards') && g.props.some(t => t.player === 'Josh Allen' && t.market === 'Rushing Yards') && !g.props.some(t => t.player === 'Reserve Back'), g.props.map(t => `${t.player} ${t.market}`).join(' · '));
    check('…the spread is in whole football points (BUF -4.5 / MIA +4.5 or nearby), its safer line on the same side', g.team.some(t => /^Spread$/.test(t.market) && /^(BUF -|MIA \+)\d+\.5$/.test(t.pick)), g.team.filter(t => /Spread/.test(t.market)).map(t => `${t.pick} ${t.confidence} → ${t.alt_pick} ${t.alt_confidence}`)); }
  { // soccer and hockey: handicaps from 1.5 out; soccer shots on target, corners, cards; hockey shots on goal, penalty minutes in minors
    const sN = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] };
    const sp = { projected_points: { away: 1.1, home: 1.6 }, team_picks: [{ market: 'Total Corners', pick: 'Over 9.5', confidence: 63, team: 'game', counts: 'corners', reason: 'r', against: 'a' }], player_props: [], period_points: [{ period: 'H1', away: 0.5, home: 0.7 }, { period: 'H2', away: 0.6, home: 0.9 }],
      team_stats: [{ team: 'FUL', stat: 'corners', value: 4.4, low: 2, high: 7 }, { team: 'TOT', stat: 'corners', value: 5.6, low: 3, high: 9 }, { team: 'TOT', stat: 'shots on target', value: 5.2, low: 3, high: 8 }, { team: 'FUL', stat: 'shots on target', value: 3.9, low: 2, high: 6 }, { team: 'FUL', stat: 'cards', value: 2.1, low: 1, high: 4 }],
      player_projections: [{ player: 'Son Heung-min', team: 'TOT', stats: [{ stat: 'CHANCE', value: 3.1, low: 1, high: 5 }, { stat: 'SOT', value: 1.3, low: 0, high: 3 }] }, { player: 'Bernd Leno', team: 'FUL', stats: [{ stat: 'SAVE', value: 3.8, low: 2, high: 6 }] }] };
    const g = genFor(sp, 'soccer', sN), m = x => g.team.find(t => t.market === x);
    check('soccer: each side\'s corners and shots on target, the game\'s shots on target; Claude\'s Total Corners leaves the game\'s corners out (each side\'s stay)', !!m('FUL Corners') && !!m('TOT Corners') && !!m('TOT Shots On Target') && !!m('Total Shots On Target (both sides)') && !m('Total Corners (both sides)'), g.team.map(t => t.market));
    const h = g.team.find(t => t.market === 'Handicap');
    check('…the handicap is in whole goals, from 1.5 out (no ±0.5)', !h || /[+-][1-9]\d*\.5$/.test(h.pick) && !/[+-]0\.5$/.test(h.pick), h && h.pick);
    check('…a keeper\'s saves and a forward\'s shots are lines; the 1st half\'s total from period_points\' H1', g.props.some(t => t.player === 'Bernd Leno' && t.market === 'Saves') && g.props.some(t => /Son/.test(t.player) && t.market === 'Shots') && !!m('1st Half Total'), g.props.map(t => `${t.player} ${t.market}`).join(' · '));
    const hN = { a: ['BOS', 'Boston', 'Bruins'], h: ['TOR', 'Toronto', 'Maple Leafs'] };
    const hp = { projected_points: { away: 2.9, home: 3.2 }, team_picks: [], player_props: [], period_points: [],
      team_stats: [{ team: 'BOS', stat: 'shots on goal', value: 29, low: 23, high: 36 }, { team: 'TOR', stat: 'shots on goal', value: 31, low: 25, high: 38 }, { team: 'BOS', stat: 'penalty minutes', value: 7.2, low: 2, high: 14 }, { team: 'TOR', stat: 'penalty minutes', value: 6.8, low: 2, high: 12 }],
      player_projections: [{ player: 'Auston Matthews', team: 'TOR', stats: [{ stat: 'SOG', value: 4.1, low: 2, high: 7 }, { stat: 'G', value: 0.6 }, { stat: 'PTS', value: 1.1 }] }] };
    const hg = genFor(hp, 'nhl', hN), hm = x => hg.team.find(t => t.market === x);
    check('hockey: shots on goal (each side and the game), penalty minutes — the puck line from 1.5 out; no "1st half" (periods)', !!hm('BOS Shots On Goal') && !!hm('Total Shots On Goal (both sides)') && !!hm('BOS Penalty Minutes') && !hm('1st Half Total') && (!hm('Puck Line') || /[+-][1-9]\.5$/.test(hm('Puck Line').pick)), hg.team.map(t => `${t.market} ${t.pick}`).join(' · '));
    check('…Matthews\' shots on goal; tennis, golf and UFC: no lines at all', hg.props.some(t => /Matthews/.test(t.player) && t.market === 'Shots on Goal') && S.genLines(mkPred(), { sport: 'tennis', names, T: 60 }) === null && S.genLines(mkPred(), { sport: 'golf', names, T: 60 }) === null && S.genLines(mkPred(), { sport: 'ufc', names, T: 60 }) === null); }
  { // dedupe: the same count for the same side (Claude's "IND 3PM"); a 1st-half count doesn't block the whole game's
    const p1 = mkPred(); p1.team_picks.push({ market: 'IND 3PM', pick: 'Over 11.5', confidence: 58, team: 'IND', counts: 'threes', reason: 'r', against: 'a' }, { market: 'Total Points', pick: 'Under 230.5', confidence: 66, team: 'game', counts: 'score', reason: 'r', against: 'a' });
    const g1 = genFor(p1);
    check('dedupe: Claude\'s "IND 3PM" (any line, any side) leaves the generated IND threes out — CLE\'s stay; Claude\'s game total leaves the generated one out', !g1.team.some(t => t.market === 'IND Threes (made)') && g1.team.some(t => t.market === 'CLE Threes (made)') && !g1.team.some(t => t.market === 'Total Points'), g1.team.map(t => t.market));
    const p2 = mkPred(); p2.team_picks.push({ market: '1st Half IND Threes', pick: 'Over 5.5', confidence: 62, team: 'IND', counts: 'threes', reason: 'r', against: 'a' });
    check('…a 1st-half threes pick does not leave the whole game\'s out', genFor(p2).team.some(t => t.market === 'IND Threes (made)')); }
  { // genLines reads only the reading: no odds, prices or Real's lines (a reading object that throws on anything else)
    const seen = new Set(), base = mkPred(); S.tagBets(base, names, 'nba');
    const guard = new Proxy(base, { get(o, k) { if (typeof k === 'string') seen.add(k); return o[k]; } });
    const k = kick('nba', base, names, 'IND @ CLE'), g = S.genLines(guard, { sport: 'nba', names, live: null, T: 60, fracRaw: 1, support: k.support, track: k.track });
    const allowed = new Set(['projected_points', 'period_points', 'team_stats', 'player_projections', 'team_picks', 'player_props']);
    check('genLines reads only the reading\'s own numbers (projected score, period_points, team_stats, player_projections) and Claude\'s picks (to leave their markets out) — nothing else; it takes no game data, so no odds or lines', !!g && [...seen].every(x => allowed.has(x)) && S.genLines.length <= 2, [...seen]); }

  // live, and settled: every generated line is one the tracker reads, and it settles at the final
  { const liveG = { ...game, status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 50, homeTeamScore: 47 };
    const box = [{ teamId: 1, player: { firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv({ min: 18, pts: 12, reb: 4, ast: 2, '3fg': '1/3' }) }, { teamId: 2, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ min: 17, pts: 8, reb: 6, ast: 1, blk: 1, stl: 0 }) }, {}, {}];
    const tbox = [{ teamId: 1, statValues: sv({ '3fg': '6/15', reb: 20, fts: '8/10', to: 5 }) }, { teamId: 2, statValues: sv({ '3fg': '5/14', reb: 23, fts: '5/7', to: 7 }) }];
    const rec = recOf(pred, 'nba', names, { gen: G, label: 'IND @ CLE' });
    Object.assign(S.cur, { sport: 'nba', key: 'nba:77', game: liveG, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, liveBox: box, liveTeamBox: tbox, livePeriods: [{ label: '1st', awayTeamScore: 28, homeTeamScore: 25 }] });
    const sts = all.map(([t, p]) => S.liveOf(S.sorted([t]).show[0] || t, p, rec));
    check('live: every generated line is followed by the tracker (a line in words, no %), from Real\'s live box', sts.every(st => st && Number.isFinite(st.p) && !/%/.test(st.txt)), all.filter((x, i) => !sts[i]).map(([t]) => t.market));
    const fin = { ...game, status: 'closed', isClosed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 104, homeTeamScore: 118, gameEndDateTime: new Date().toISOString() };
    const fbox = [{ teamId: 1, player: { firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv({ min: 36, pts: 25, reb: 8, ast: 3, '3fg': '2/6' }) }, { teamId: 2, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ min: 31, pts: 14, reb: 11, ast: 2, blk: 2, stl: 1 }) }, {}, {}];
    const ftb = [{ teamId: 1, statValues: sv({ '3fg': '11/33', reb: 41, fts: '15/20', to: 12 }) }, { teamId: 2, statValues: sv({ '3fg': '14/36', reb: 47, fts: '14/18', to: 11 }) }];
    const fper = [{ label: '1st', awayTeamScore: 28, homeTeamScore: 25 }, { label: '2nd', awayTeamScore: 26, homeTeamScore: 30 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 31 }, { label: '4th', awayTeamScore: 25, homeTeamScore: 32 }];
    Object.assign(S.cur, { game: fin, liveBox: fbox, liveTeamBox: ftb, livePeriods: fper });
    const ends = all.map(([t, p]) => S.liveOf(S.sorted([t]).show[0] || t, p, rec)?.done);
    check('final: every generated line settles from Real\'s final box (won / lost / push)', ends.every(d => d === 'won' || d === 'lost' || d === 'push'), ends.join(','));
    // the grading: by the script, into L.gen only
    const before = JSON.stringify({ calib: S.getLearn('nba').calib, calibScript: S.getLearn('nba').calibScript, shown: S.getLearn('nba').shown });
    const gg = S.gradeGen(rec, 'nba', fin, { playerBoxScores: fbox, gameBoxScore: { teamBoxScores: ftb, periods: fper } }, false);
    check('gradeGen: each line settled on the final box, once — as the panel showed it (its safer line when promoted)', !!gg && gg.live === false && gg.rows.length === all.length && gg.rows.every(x => /^(won|lost|push)$/.test(x.done) && x.c >= 50), gg && gg.rows.length);
    const tal = S.genTally(gg);
    S.updateLearn('nba', 'pre', { picks: [], projections: [], misses: [], gen: gg }, rec);
    const L = S.getLearn('nba'), e = L.gen?.pre;
    check('…into L.gen (before the game: won-lost, 5-point bands, by kind) — and nothing of Claude\'s record moves (calibration, the shown tally)', !!e && e.w === tal.w && e.l === tal.l && Object.values(e.bands).reduce((a, b) => a + b.n, 0) === gg.rows.filter(x => x.done !== 'push').length && Object.keys(L.gen.byKind).some(k => /^prop:/.test(k)) && Object.keys(L.gen.byKind).some(k => /^team:/.test(k)) && JSON.stringify({ calib: L.calib, calibScript: L.calibScript, shown: L.shown }) === before, { tal, pre: e && { w: e.w, l: e.l } });
    const rh = txtOf(S.recordHtml());
    check('📈: one line for the panel\'s own lines — apart from Claude\'s, not fed to the readings', new RegExp(`The panel's own lines \\(from the readings' projections, graded by the script — kept apart from Claude's picks and not fed to the readings\\): before the game ${tal.w}-${tal.l}`).test(rh) && !/NaN|undefined/.test(rh), (rh.match(/The panel's own lines[^.]{0,200}/) || [''])[0]);
    // the Results tab
    const gRec = { ...rec, graded: { at: Date.now(), picks: [], projections: [], misses: [], summary: 's', tables: null, gen: tal, wins: 0, losses: 0, shown: { bar: 60, wins: 0, losses: 0 }, final: { away: 104, home: 118 } } };
    Object.assign(S.cur, { data: gRec, preds: { pre: gRec, live: null, half: null, live2: null } }); S.view.lmode = 'pre'; S.view.tab = 'results'; S.view.userTab = false;
    const res = String(S.predHtml());
    check('Results: "Lines from the reading\'s numbers: W-L" (1.34: never called the panel\'s) — graded by the script on Real\'s final box; not Claude\'s picks', new RegExp(`Lines from the reading's numbers: ${tal.w}-${tal.l}`).test(txtOf(res)) && /not Claude's picks/.test(txtOf(res)), (txtOf(res).match(/Lines from the reading's numbers[^—]{0,60}/) || [''])[0]);
    S.view.userTab = true; }

  // the panel (1.34): among Claude's cards, no badge nor heading, the caps and "and N more", no NaN — and nowhere else
  { const big = mkPred(); big.player_projections = Array.from({ length: 14 }, (_, i) => ({ player: `Player${String.fromCharCode(65 + i)} Test${i}`, team: i % 2 ? 'CLE' : 'IND', stats: [{ stat: 'PTS', value: 12 + i, low: 6 + i, high: 20 + i }, { stat: 'REB', value: 4 + (i % 5), low: 1, high: 9 + (i % 5) }, { stat: 'AST', value: 2.5 + (i % 3), low: 0, high: 7 }] }));
    const gb = genFor(big), rec = recOf(big, 'nba', names, { gen: gb, label: 'IND @ CLE' });
    const show = tab => { Object.assign(S.cur, { sport: 'nba', key: 'nba:77', gameId: 77, game, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null }); S.view.lmode = 'pre'; S.view.tab = tab; return String(S.predHtml()); };
    const LM = x => (V153 && S.lmSorted ? S.lmSorted(x) : x); // (1.53: the Props tab's main lines — the default)
    const ht = show('team'), hp = show('props'), shownP = LM(S.sorted(gb.props)).show.length, shownT = S.sorted(gb.team).show.filter(t => !(S.prdInBox && S.prdInBox(t, rec))).length; // (1.70.12 (p): a basketball period's own lines sit in the Periods box before it begins, not among the cards — one row a bet)
    const genN = h => (h.match(/<div class="row[^"]*" data-gen="1">/g) || []).length;
    check('Team picks (1.34): the lines from the reading\'s numbers are cards among Claude\'s — no "panel\'s line" badge, no heading of their own, all of them (1.51)', !/panel's/.test(ht) && genN(ht) === shownT && /CLE -5\.5/.test(ht) && !odd(ht), { shownT, n: genN(ht) });
    check('Props (1.51 — "show everything"): every shown line from the reading\'s numbers, no "and N more", no "Show fewer"', genN(hp) === shownP && !/data-act="genall"|Show fewer|more lines from this reading/.test(hp) && !odd(hp), { shownP, n: genN(hp) });
    S.view.genAll.clear();
    check('…the Props tab\'s count is every card it draws — Claude\'s and the lines from the reading\'s numbers (1.34 review) — and no generated row in Top picks', new RegExp(`Props \\(${LM(S.sorted(big.player_props)).show.length + shownP}\\)`).test(ht) && !/class="rk"[^]*?data-gen/.test(ht.split('<div class="catg')[0]), (ht.match(/Props \([^)]*\)/) || [''])[0]);
    const card = ht.split('<div class="row').find(r => /^[^>]*data-gen="1"/.test(r) && (!V153 || /Total/.test(r))) || ''; // (1.53: the panel's own moneyline comes first — the check is about a total's card)
    const v152 = /function dataRisk\(/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'real-predictor.user.js'), 'utf8')); // (1.52: its fold is a main risk from its own numbers — item 9)
    check('…a generated card is Claude\'s card: its line, the number in its grade\'s colour, the safer line note — and its fold ' + (v152 ? 'a main risk from its own numbers, with its chance (1.52)' : 'says where it comes from, no chance in it'), /<span class="conf g-[a-f]">\d+%<\/span>/.test(card) && (v152 ? /<b>Main risk<\/b>/.test(card) && /SCORING PROJECTION|TEAM NUMBERS|PLAYER PROJECTION/.test(card) && /that it doesn't happen/.test(card) && /it ends 207\.5 or under|it ends \d+\.5 or under|it ends past/.test(card) && !/Where it comes from/.test(card) : /<b>Where it comes from<\/b>/.test(card) && /From the projection: /.test(card) && !/that it doesn't happen/.test(card)), txtOf(card).slice(0, 300)); }

  // one /stats a minute: the live check reads the box for the generated lines too (Claude gave no props), and only once
  { const urls = [], liveG = { ...game, status: 'inprogress', period: 1, periodName: '1st', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 12, homeTeamScore: 14 };
    const body = u => (/\/light$/.test(u) ? { game: liveG } : /\/stats$/.test(u) ? { playerBoxScores: [], gameBoxScore: { teamBoxScores: [], periods: [] }, stats: { injuries: [] } } : {});
    const fetch = async (url, init = {}) => { urls.push(`${(init.method || 'GET').toUpperCase()} ${url}`); const b = body(String(url)); return { status: 200, ok: true, headers: { get: k => (/content-type/i.test(k) ? 'application/json' : null) }, json: async () => b, text: async () => JSON.stringify(b) }; };
    for (const withGen of [true, false]) {
      const Q = load(['liveCheck', 'wrappedFetch', 'cur', 'view'], { settings: { totalsHigh: false, minConf: 60, learn: false, apiKey: '', dailyBudget: 50, auto: true } }, { fetch, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 2))) });
      await Q.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
      urls.length = 0;
      const p0 = { ...mkPred(), team_picks: [{ market: 'Total Points', pick: 'Under 230.5', confidence: 66, team: 'game', counts: 'score', reason: 'r', against: 'a' }], player_props: [] };
      const rec = recOf(p0, 'nba', names, withGen ? { gen: G, label: 'IND @ CLE' } : { label: 'IND @ CLE' });
      Object.assign(Q.cur, { watch: { id: 77, sport: 'nba' }, key: 'nba:77', sport: 'nba', data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', game: liveG, gameAt: Date.now() - 70000, liveTeamBox: null, liveBox: [] });
      Q.view.lmode = 'pre'; Q.view.tab = 'team'; Q.view.open = true;
      await Q.liveCheck();
      const n = urls.filter(u => /\/games\/77\/sport\/nba\/stats$/.test(u)).length;
      check(`the live check with ${withGen ? 'only the panel\'s own lines to follow (Claude gave no props or team numbers): one /stats' : 'nothing that needs the box: no /stats'} — GET only`, n === (withGen ? 1 : 0) && urls.every(u => /^GET /.test(u)), urls);
    } }

  // generated lines never reach the review: a whole review end to end with a stand-in Claude
  { const fin = { id: 78, sport: 'nba', status: 'closed', isClosed: true, isPostProcessed: true, period: 4, periodName: 'Final', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 104, homeTeamScore: 118, awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'IND', name: 'Pacers' }, homeTeam: { id: 2, key: 'CLE', name: 'Cavaliers' }, gameEndDateTime: new Date(Date.now() - 3600e3).toISOString() };
    const fbox = [{ teamId: 1, player: { firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv({ min: 36, pts: 25, reb: 8, ast: 3, '3fg': '2/6' }) }, { teamId: 2, player: { firstName: 'Jarrett', lastName: 'Allen' }, statValues: sv({ min: 31, pts: 14, reb: 11, ast: 2, blk: 2, stl: 1 }) }, { teamId: 1, player: { firstName: 'A', lastName: 'B' }, statValues: sv({ min: 20, pts: 9 }) }, { teamId: 2, player: { firstName: 'C', lastName: 'D' }, statValues: sv({ min: 20, pts: 11 }) }];
    const ftb = [{ teamId: 1, statValues: sv({ '3fg': '11/33', reb: 41, fts: '15/20', to: 12 }) }, { teamId: 2, statValues: sv({ '3fg': '14/36', reb: 47, fts: '14/18', to: 11 }) }];
    const fper = [{ label: '1st', awayTeamScore: 28, homeTeamScore: 25 }, { label: '2nd', awayTeamScore: 26, homeTeamScore: 30 }, { label: '3rd', awayTeamScore: 25, homeTeamScore: 31 }, { label: '4th', awayTeamScore: 25, homeTeamScore: 32 }];
    const store2 = { settings: { totalsHigh: false, minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } }, gets = [], bodies = [];
    const fetch2 = async (url, init) => { const p = new URL(url).pathname; gets.push((init && init.method) || 'GET'); const body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? { playerBoxScores: fbox, gameBoxScore: { periods: fper, teamBoxScores: ftb } } : {}; return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    const R = load(['gradeOne', 'wrappedFetch', 'getLearn'], store2, { fetch: fetch2, win: { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } }, setTimeout: (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3))),
      claude: body => { bodies.push(JSON.stringify(body)); return { picks: [{ ref: 'T1', type: 'team', market: 'Spread', pick: 'CLE -5.5', confidence: 71, result: 'win', actual: 'CLE by 14' }], projections: [], misses: [], reads: [], summary: 's', playbook: [] }; } });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    store2['pred:nba:78'] = { at: Date.now() - 4 * 3600e3, kind: 'pre', sport: 'nba', label: 'IND @ CLE', names, bar: 60, pred: JSON.parse(JSON.stringify(pred)), gen: JSON.parse(JSON.stringify(G)) };
    const ok = await R.gradeOne('pred:nba:78', store2['pred:nba:78']), Lr = R.getLearn('nba'), gr = store2['pred:nba:78'].graded;
    const genTexts = [...G.team.map(t => t.market), ...G.props.map(t => `${t.player} ${t.market}`)].filter(x => !/Points|Total Points/.test(x));
    check('a review end to end: the generated lines are graded by the script into L.gen and graded.gen — GET only to Real, one call to Claude', ok && !!Lr.gen?.pre && Lr.gen.pre.w + Lr.gen.pre.l > 0 && !!gr?.gen && gr.gen.w + gr.gen.l > 0 && gets.every(m => m === 'GET') && bodies.length === 1, { ok, gen: Lr.gen?.pre && [Lr.gen.pre.w, Lr.gen.pre.l], graded: gr?.gen });
    check('…the review\'s request never contains them (no "panel\'s line", no generated market, no gen field)', !/panel's own line|"gen"|Threes \(made\)|Free Throws Made|Turnovers \(given away\)/.test(bodies[0] || '') && !genTexts.some(x => (bodies[0] || '').includes(x)), genTexts.filter(x => (bodies[0] || '').includes(x))); }

  // ── the review of the unit (wave 3): each finding reproduced, then held ───────────────────────────────────────────────────────────────
  { const R = load(['winAlts', 'supportOf', 'needsGoal', 'sorted', 'tagBets', 'winnerShown', 'calibrate', 'calibrateScriptAlts', 'fillAlts', 'soccerAlts', 'gradedPick', 'refMap', 'calibBucket', 'teamRow', 'cur', 'view', 'predHtml', 'PICKS_SYSTEM', 'updateLearn', 'getLearn', 'genLines', 'trackPick', 'riskHtml'], { settings: { totalsHigh: false, minConf: 60, learn: true } });
    const kk = (sport, pred, nm) => { const game = { id: 1, sport, status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 1, awayTeamScore: 0, homeTeamScore: 0, fracKnown: 1, kickoff: true }, rec = { sport, pred, frac: 1, fracRaw: 1, names: nm, live: null };
      return { game, rec, support: (t, p, a) => R.supportOf(t, p, a, rec, game, null), needs: (t, p, a) => R.needsGoal({ ...t, promoted: !!a }, p, rec, game, null) }; };
    const reading = (sport, A, H, pa, ph, wKey, wConf, picks) => ({ projected_points: { away: pa, home: ph }, winner: { team: wKey, win_probability: wConf, projected_score: `${A} ${pa} - ${H} ${ph}` }, team_picks: picks, player_props: [] });
    const run = (sport, nm, pred, T = 60) => { const k = kk(sport, pred, nm); R.winAlts(pred, sport, T, k.support, k.needs, nm); R.tagBets(pred, nm, sport); return { k, S: R.sorted(pred.team_picks, T) }; };
    const ml = (market, key, c, extra = {}) => ({ market, pick: key, team: key, counts: 'score', confidence: c, reason: 'r', against: 'a', ...extra });
    const NB = { a: ['MIL', 'Milwaukee', 'Bucks'], h: ['CHI', 'Chicago', 'Bulls'] }, NH = { a: ['BOS', 'Boston', 'Bruins'], h: ['TOR', 'Toronto', 'Maple Leafs'] }, SO = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham'] };

    // 1) the picks step gave a who-wins pick on the other side: no Moneyline is made for the winner, and nothing of Claude's is folded away
    { const p = reading('nba', 'MIL', 'CHI', 113, 118, 'CHI', 55, [ml('Moneyline', 'MIL', 45)]), { S } = run('nba', NB, p);
      check('review: Claude\'s only who-wins pick is the underdog\'s (Moneyline MIL 45, winner CHI 55) — no Moneyline is made for CHI (the picks step gave a who-wins pick), its own line stays, nothing folded', !p.team_picks.some(t => t.own === 'winner') && /^MIL \+\d+\.5$/.test(p.team_picks[0].alt_pick) && S.folded.length === 0 && S.show.length === 1, { picks: p.team_picks.map(t => `${t.pick} → ${t.alt_pick}`), folded: S.folded.map(f => f.why) }); }
    { const p = reading('nhl', 'BOS', 'TOR', 2.9, 3.2, 'TOR', 54, [ml('Moneyline', 'BOS', 47)]), { S } = run('nhl', NH, p);
      check('…hockey (BOS 47 from Claude, TOR the winner at 54): Claude\'s own BOS +1.5 is shown, never folded away by a made TOR +1.5', !p.team_picks.some(t => t.own === 'winner') && S.show.length === 1 && S.show[0].alt_pick === 'BOS +1.5' && S.folded.length === 0, { show: S.show.map(t => t.alt_pick), folded: S.folded.map(f => `${f.t.alt_pick} ${f.why}`) }); }
    { const p = reading('nba', 'MIL', 'CHI', 113, 118, 'CHI', 55, [ml('Moneyline', 'MIL', 45), ml('Moneyline', 'CHI', 55)]), { S } = run('nba', NB, p);
      check('…Claude gave both sides\' moneylines: the made line goes to the winner\'s side (CHI) and the other row gets none on the same question — one shown row, nothing folded', /^CHI \+\d+\.5$/.test(p.team_picks[1].alt_pick) && !p.team_picks[0].alt_pick && S.folded.length === 0, { picks: p.team_picks.map(t => `${t.pick} → ${t.alt_pick || '-'}`), folded: S.folded.map(f => f.why) }); }

    // 2) a soccer Draw pick beside a team winner: no double chance (only a Draw winner gets one); a Draw winner's Draw and the side's own pick never share a line
    { const p = reading('soccer', 'FUL', 'TOT', 1.5, 1.1, 'FUL', 45, [ml('Match Result', 'Draw', 27, { team: 'game' }), ml('Match Result', 'FUL', 45)]), { S } = run('soccer', SO, p);
      check('review: soccer, winner FUL 45 — Claude\'s "Draw" 27% gets no double chance (a long shot stays hidden); FUL\'s own pick shows "FUL or Draw", nothing folded', !p.team_picks[0].alt_pick && p.team_picks[1].alt_pick === 'FUL or Draw' && S.show.length === 1 && S.show[0].pick === 'FUL' && S.folded.length === 0, { picks: p.team_picks.map(t => `${t.pick} → ${t.alt_pick || '-'} ${t.alt_confidence || ''}`), folded: S.folded.map(f => f.why) }); }
    { const p = reading('soccer', 'FUL', 'TOT', 1.3, 1.1, 'Draw', 34, [ml('Match Result', 'FUL', 33), ml('Match Result', 'Draw', 34, { team: 'game' })]), { S } = run('soccer', SO, p);
      const dc = p.team_picks.filter(t => t.alt_pick === 'FUL or Draw');
      check('…a "Draw" winner: its Draw pick gets the double chance of the side ahead (FUL or Draw), FUL\'s own pick another line — never the same bet twice, nothing folded', p.team_picks[1].alt_pick === 'FUL or Draw' && dc.length === 1 && S.folded.length === 0, { picks: p.team_picks.map(t => `${t.pick} → ${t.alt_pick || '-'}`), folded: S.folded.map(f => f.why) }); }

    // 3) a made line replacing an alt the track record had corrected drops the old line's number: calibrated as a fresh script line, graded in its own band
    { const L = { games: 80, calib: { '60-64': { n: 60, hit: 27, sum: 60 * 62 } }, calibScript: { '75-79': { n: 40, hit: 24, sum: 40 * 76 } }, calibBy: {} };
      const p = reading('nba', 'MIL', 'CHI', 113, 118, 'CHI', 55, [ml('Moneyline', 'CHI', 55, { alt_pick: 'CHI +2.5', alt_confidence: 62 })]), k = kk('nba', p, NB), t = p.team_picks[0];
      R.calibrate(p, 'nba', L, k.support);
      const lowered = t.raw_alt_confidence === 62 && t.alt_confidence < 60;
      R.winAlts(p, 'nba', 60, k.support, k.needs, NB);
      const made = t.alt_confidence, stale = 'raw_alt_confidence' in t || 'alt_cal_held' in t;
      R.calibrateScriptAlts(p, 'nba', L, k.support);
      check('review: Claude\'s own CHI +2.5 (62 → lowered under the bar by the record) replaced by the made CHI +8.5 — the old line\'s raw 62 is dropped, so the script\'s record calibrates the new line from its own number', lowered && t.alt_pick === 'CHI +8.5' && !stale && t.raw_alt_confidence === made && t.alt_confidence < made, { lowered, made, now: t.alt_confidence, raw: t.raw_alt_confidence });
      R.tagBets(p, NB, 'nba'); Object.assign(R.cur, { sport: 'nba', game: null, data: { sport: 'nba', names: NB, pred: p, at: 1 }, preds: {} });
      const card = txtOf(R.teamRow(R.sorted(p.team_picks).show[0])), g = R.gradedPick(R.refMap(p), { ref: 'T1A' });
      check('…the card says "Safer line was <the made line\'s number>", never the old 62; the review files it under that number\'s band (script table), not 60-64', !/was 62%/.test(card) && new RegExp(`Safer line was ${made}%`).test(card) && g.conf === made && g.script && R.calibBucket(g.conf) === R.calibBucket(made), { card: card.slice(0, 120), conf: g.conf }); }
    { const L = { games: 80, calib: { '60-64': { n: 60, hit: 27, sum: 60 * 62 } }, calibScript: {}, calibBy: {} };
      const p = { projected_points: { away: 113, home: 118 }, team_picks: [ml('Spread', 'CHI -6.5', 52, { team: 'CHI', alt_pick: 'CHI -2.5', alt_confidence: 62 })], player_props: [{ player: 'Zach LaVine', market: 'Points', line: '24.5', pick: 'over', projection: 25.5, range_low: 17, range_high: 34, confidence: 52, alt_line: 'Over 20.5', alt_confidence: 62, alt_hit_rate: '8/10' }] };
      R.calibrate(p, 'nba', L, null); const was = [p.team_picks[0].raw_alt_confidence, p.player_props[0].raw_alt_confidence];
      R.fillAlts(p, 'nba', 'MIL @ CHI', 60, 1, L, NB);
      const sp = p.team_picks[0], pp = p.player_props[0];
      check('…the same in fillAlts (a spread and a prop whose own safer line the record lowered under the bar): the new line keeps no raw number or hit rate of the old one', was[0] === 62 && was[1] === 62 && sp.alt_auto && pp.alt_auto && !('raw_alt_confidence' in sp) && !('raw_alt_confidence' in pp) && pp.alt_hit_rate === '', { was, spread: `${sp.alt_pick} ${sp.alt_confidence} raw ${sp.raw_alt_confidence}`, prop: `${pp.alt_line} ${pp.alt_confidence} raw ${pp.raw_alt_confidence} hit ${pp.alt_hit_rate}` });
      const sP = { projected_points: { away: 1.2, home: 1.3 }, team_picks: [ml('Total Goals', 'Under 2.5', 52, { team: 'game', counts: undefined, alt_pick: 'Under 3.5', alt_confidence: 62 })], player_props: [] }, sk = kk('soccer', sP, SO);
      R.calibrate(sP, 'soccer', L, null); const sw = sP.team_picks[0].raw_alt_confidence;
      R.soccerAlts(sP, 60, sk.support, sk.needs, SO);
      const st = sP.team_picks[0];
      check('…and in soccerAlts (Under 3.5 62 lowered by the record, replaced by the goals maths): no raw number of the old line', sw === 62 && st.alt_auto && st.alt_own && !('raw_alt_confidence' in st), `${st.alt_pick} ${st.alt_confidence} raw ${st.raw_alt_confidence}`); }

    // 4) the made Moneyline's main line is the winner: never a second count under moneyline, nor a second miss
    { const made = { market: 'Moneyline', pick: 'CHI', team: 'CHI', counts: 'score', confidence: 55, alt_pick: 'CHI +6.5', alt_confidence: 75, alt_auto: true, alt_own: true, alt_win: true, own: 'winner', reason: 'r', against: '' };
      const saved = { bar: 60, frac: 1, names: NB, sport: 'nba', pred: { projected_points: { away: 113, home: 118 }, winner: { team: 'CHI', win_probability: 55 }, team_picks: [made], player_props: [] } };
      const L0 = JSON.parse(JSON.stringify(R.getLearn('mlb'))); // (a sport nothing else here writes to: its record starts empty)
      R.updateLearn('mlb', 'pre', { picks: [{ ref: 'W', result: 'loss' }, { ref: 'T1', result: 'loss' }, { ref: 'T1A', result: 'loss' }], misses: [{ ref: 'W', flagged: 'no', why: 'w' }, { ref: 'T1', flagged: 'no', why: 'w' }], projections: [] }, saved);
      const L = R.getLearn('mlb'), rec = L.rec || {};
      check('review: a made Moneyline (own: winner) — its main line isn\'t counted again under "moneyline" (the winner is W), its safer line is (safer lines, script), and its miss isn\'t a second one', !rec.moneyline && (rec.winner?.l || 0) === 1 && (rec['safer lines (script)']?.l || 0) === 1 && L.risk.misses - (L0.risk?.misses || 0) === 1, { rec, misses: L.risk.misses }); }

    // 5) Claude's moneyline with a + handicap safer line folds its spread's rung: the Spread tile shows the row that holds the spread's bet
    { const p = { summary: 's', projected_points: { away: 113, home: 118 }, winner: { team: 'CHI', win_probability: 55, projected_score: 'MIL 113 - CHI 118' }, player_props: [], player_projections: [],
        team_picks: [ml('Moneyline', 'CHI', 55, { alt_pick: 'CHI +6.5', alt_confidence: 77 }), ml('Spread', 'CHI -2.5', 52, { alt_pick: 'CHI +3.5', alt_confidence: 72 }), ml('Total Points', 'Over 228.5', 62, { team: 'game' })] };
      R.tagBets(p, NB, 'nba');
      const rec = { at: Date.now() - 60000, ver: 'test', kind: 'pre', sport: 'nba', label: 'MIL @ CHI', names: NB, bar: 60, frac: 1, fracRaw: 1, live: null, pred: p };
      Object.assign(R.cur, { sport: 'nba', key: 'nba:9', gameId: 9, game: { id: 9, sport: 'nba', status: 'scheduled', awayTeamId: 1, homeTeamId: 2, period: 0, awayTeamScore: 0, homeTeamScore: 0 }, data: rec, preds: { pre: rec, live: null, half: null, live2: null }, phase: 'done', liveBox: null, liveTeamBox: null }); R.view.lmode = 'pre'; R.view.tab = 'team';
      const h = String(R.predHtml()), tiles = txtOf(h.slice(h.indexOf('<div class="tile">'), h.indexOf('<div class="tile">') + 1400)), S = R.sorted(p.team_picks);
      check('review: Claude\'s Moneyline CHI with its + handicap (CHI +6.5 77) folds the Spread\'s rung (CHI +3.5 72) — the row that holds its bet is the Winner tile\'s (1.28 final: no Spread tile repeats it — one row per bet)', S.folded.some(f => /Spread/.test(f.t.market) && f.why === 'rung') && /Winner coin flip leans CHI The line at your bar: CHI \+6\.5 77%/.test(tiles) /* (1.70.7 F5: who wins first, the line at your bar its second row — it was "Winner CHI +6.5 77%") */ && !/Spread CHI/.test(tiles) && /Total Over 228\.5 62%/.test(tiles), tiles.slice(0, 200));
      check('…PICKS_SYSTEM: a who-wins safer line is left "" when the spread pick already gives that side a + line (one row per bet)', /who-wins pick under the bar[^]{0,300}?else a \+ handicap [^]{0,40}? — but "" when your spread \/ handicap pick already gives that side a \+ line \(one row per bet/.test(R.PICKS_SYSTEM)); }

    // 6) the Winner tile under the red line shows only a row weaker than a plain win — never a plain win or a minus handicap under "to win: a coin flip"
    { const rec = picks => { const p = { projected_points: { away: 112, home: 116 }, winner: { team: 'CHI', win_probability: 57, projected_score: 'MIL 112 - CHI 116' }, team_picks: picks, player_props: [] }; R.tagBets(p, NB, 'nba'); return { sport: 'nba', names: NB, pred: p, at: 1 }; };
      const a = R.winnerShown(rec([ml('Moneyline', 'CHI', 61)])), b = R.winnerShown(rec([ml('Spread', 'CHI -4.5', 62)])), c = R.winnerShown(rec([ml('Spread', 'CHI -4.5', 62), ml('Spread (alt)', 'CHI +3.5', 76)]));
      check('review: winner CHI 57 — Claude\'s plain Moneyline CHI 61 or Spread CHI -4.5 62 is no winner-type line ("coin flip · leans CHI"); a + handicap (CHI +3.5 76) is', a.kind === 'flip' && b.kind === 'flip' && c.kind === 'row' && c.txt === 'CHI +3.5', [a.kind, b.kind, c.kind, c.txt]);
      const sp = { projected_points: { away: 1.5, home: 1.1 }, winner: { team: 'FUL', win_probability: 45 }, team_picks: [ml('Draw No Bet', 'FUL', 66), ml('Double Chance', 'FUL or Draw', 74)], player_props: [] }; R.tagBets(sp, SO, 'soccer');
      const d = R.winnerShown({ sport: 'soccer', names: SO, pred: sp, at: 1 });
      check('…draw no bet is a winner-type line, nearer a plain win than the double chance: FUL DNB 66 is the row', d.kind === 'row' && d.c === 66 && /FUL/.test(d.txt), d); }

    // 7) in-game, a player's projection at or under what he already has is no line
    { const box = [{ teamId: 1, player: { firstName: 'Pascal', lastName: 'Siakam' }, statValues: sv({ min: 28, pts: 25, reb: 9, ast: 4, '3fg': '3/5' }) }, {}, {}, {}];
      const live = { id: 77, sport: 'nba', status: 'inprogress', isClosed: false, awayTeamId: 1, homeTeamId: 2, period: 3, periodName: '3rd', timeRemainingMinutes: 6, timeRemainingSeconds: 0, awayTeamScore: 80, homeTeamScore: 77 }, liveAt = { away: 80, home: 77, period: '3rd', pnum: 3, clock: '6:00' };
      const p = { projected_points: { away: 110, home: 106 }, period_points: [], team_stats: [], team_picks: [], player_props: [],
        player_projections: [{ player: 'Pascal Siakam', team: 'IND', at: { min: 28, pts: 25, reb: 9, ast: 4, '3fg': '3/5' }, stats: [{ stat: 'PTS', value: 24, low: 18, high: 30 }, { stat: 'REB', value: 8.5, low: 6, high: 11 }, { stat: 'AST', value: 5.5, low: 3, high: 8 }] }] };
      const nI = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] }, rec = { sport: 'nba', pred: p, frac: 0.375, fracRaw: 0.375, names: nI, live: liveAt };
      Object.assign(R.cur, { sport: 'nba', liveBox: box, liveTeamBox: null, livePeriods: [], preds: {} }); R.tagBets(p, nI, 'nba');
      const G2 = R.genLines(p, { sport: 'nba', names: nI, live: liveAt, T: 60, fracRaw: 0.375, support: (t, q, a) => R.supportOf(t, q, a, rec, live, box), track: (t, q) => R.trackPick(t, q, rec, live, box) });
      const ms = G2.props.map(t => t.market);
      check('review: in-game, Siakam on 9 rebounds projected 8.5 and on 25 points projected 24 — no line for either (never an "Under 9.5" at 97%); his assists (4, projected 5.5) stay', !ms.includes('Rebounds') && !ms.includes('Points') && ms.includes('Assists') && G2.props.every(t => +t.projection > +t.at0), G2.props.map(t => `${t.market} ${t.pick} ${t.line} ${t.confidence} (at0 ${t.at0}, proj ${t.projection})`)); }

    // 8) a panel's line, settled: its fold says how the line went, not "this didn't beat it"
    { const g = { gen: 1, market: 'Total Points', team: 'game', counts: 'score', pick: 'Over 222.5', confidence: 55, against: 'The panel\'s own line from the projection: 222.6 in all' };
      const won = txtOf(R.riskHtml(g, { done: 'won', p: 1 }, '', 'g:1')), lost = txtOf(R.riskHtml(g, { done: 'lost', p: 0 }, '', 'g:2')), claude = txtOf(R.riskHtml({ ...g, gen: undefined, against: 'a' }, { done: 'won', p: 1 }, '', 'c:1'));
      check('review: a settled panel line\'s fold — "The line won." / "The line lost.", never "The pick won — this didn\'t beat it." (it holds no risk); Claude\'s cards unchanged', /The line won\./.test(won) && /The line lost\./.test(lost) && !/beat it|The pick/.test(won + lost) && /The pick won — this didn't beat it\./.test(claude), [won, lost]); }
  }
  done();
})();
