// 1.43 — the v1.39.0 report (GONZ @ UCLA, men's college basketball, went to overtime):
//  1. the review graded "2nd Half Total Under 83.5" and "UCLA by 0.5+ or GONZ by 2 or less" on regulation's score, Real's final box with
//     the overtime ("A pick was graded two ways" ×2, both left out of the record) — the review is told the overtime rule, and a pick whose
//     review result is what regulation's score gives, the box's another, takes the box's (counted); any other disagreement still left out;
//  2. "Big miss on the total": an in-game reading projected 141 for a game that ended 170 — a final is never below the score at the
//     reading's moment (the floor after the blend, every team sport).
// The data is made up but shaped like Real's. Plain Node, the real script through tests/_script.js.
const { load, check, done } = require('./_script');
const XHR = { XMLHttpRequest: class { open() {} setRequestHeader() {} send() {} } };
const quick = (fn, ms) => (ms >= 8000 ? 0 : setTimeout(fn, Math.min(ms, 3)));

(async () => {
  // ── 1. the review and the overtime ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const G0 = load(['GRADE_SYSTEM', 'regOnlyOf', 'REG_WORDS', 'pickTextOf'], {});
    const regOnly = ['Total Points (Regulation)', 'Reg. Time Total Points', 'Total Goals (60 min)', 'Sixty-Minute Line', '3-Way Moneyline', 'Three-Way Result Draw', '1X2', 'Match Result: Draw', 'Moneyline: Draw', 'Result: Tie', 'Double Chance: COL or Draw',
      'Total Points (not including OT)', 'Total Points (not incl. OT)', 'Total Points (ex. OT)', 'Total Points (OT excluded)', 'Total Goals (OT not included)', 'Total Points (excl. OT)', 'Total Goals without OT'];
    const withOt = ['Total Points', 'Total Points (incl. OT)', 'Total Points including OT', 'Total (OT included)', 'Spread UCLA +2.5', 'Moneyline GONZ', '2nd Half Total Under 83.5', 'Margin UCLA by 0.5+ or GONZ by 2 or less', 'Team Total Over 3.5'];
    check('1.43 re-review: REG_WORDS — every way a market names regulation, a draw, a tie, a double chance or no overtime is never taken over the review\'s result',
      regOnly.every(t => G0.REG_WORDS.test(t)), regOnly.filter(t => !G0.REG_WORDS.test(t)));
    check('…and the markets that count the overtime are (totals, incl. OT, spreads, moneylines, 2nd half, margins)', withOt.every(t => !G0.REG_WORDS.test(t)), withOt.filter(t => G0.REG_WORDS.test(t)));
    const pr = { team_picks: [{ market: 'M1', pick: 'P1' }, { market: 'M2', pick: 'P2', alt_pick: 'A2' }], player_props: [{ market: 'Points', pick: 'over', alt_line: 'Over 19.5' }] };
    check('pickTextOf: T2 / t2a / P1A by their ref, nothing for W, T0, T9', /M2 P2/.test(G0.pickTextOf(pr, 'T2')) && /A2/.test(G0.pickTextOf(pr, 't2a')) && /Over 19\.5/.test(G0.pickTextOf(pr, 'P1A')) && ['W', 'T0', 'T9', null].every(r => G0.pickTextOf(pr, r) === ''));
    check('GRADE_SYSTEM: overtime counts for every whole-game market, and for a 2nd-half or rest-of-the-game market in basketball and football; regulation-only markets, a 4th quarter (1.79.0) and hockey / baseball parts without it; soccer the 90 minutes',
      /- Overtime \(the FINAL line/.test(G0.GRADE_SYSTEM) && /In basketball and football a 2nd-half or rest-of-the-game market counts it too/.test(G0.GRADE_SYSTEM) && /Only a market that says regulation, 60 minutes, 3-way or 1X2 — a 4th-quarter market in basketball and football \(a player's too\), and in hockey and baseball a market on one period or on some innings — is graded without it\./.test(G0.GRADE_SYSTEM) /* (1.79.0, the owner: "Exclude OT for 4Q lines (keep OT included for 2H)", in football too — the approved review sentence: a 4th quarter is graded without overtime) */ && /regulation, 60 minutes, 3-way or 1X2/.test(G0.GRADE_SYSTEM) && /Soccer: 90 minutes and added time/.test(G0.GRADE_SYSTEM));
    const per = (rows) => rows.map(([label, a, h], i) => ({ label, sequence: i + 1, awayTeamScore: a, homeTeamScore: h }));
    const g = { id: 9, sport: 'ncaam', status: 'closed', isClosed: true, period: 3, periodName: 'Final/OT', awayTeamScore: 81, homeTeamScore: 78 };
    const R1 = G0.regOnlyOf(g, { gameBoxScore: { periods: per([['1st', 30, 32], ['2nd', 40, 38], ['OT', 11, 8]]) } }, 'ncaam');
    check('regOnlyOf: an overtime game — regulation\'s score (70-70), its rows only, the game at regulation\'s end', R1 && R1.game.awayTeamScore === 70 && R1.game.homeTeamScore === 70 && R1.game.period === 2 && R1.stats.gameBoxScore.periods.length === 2, R1 && R1.game);
    check('…none for a game decided in regulation, for soccer, or without period rows',
      G0.regOnlyOf({ ...g, awayTeamScore: 70, homeTeamScore: 68 }, { gameBoxScore: { periods: per([['1st', 30, 32], ['2nd', 40, 36]]) } }, 'ncaam') === null
      && G0.regOnlyOf({ ...g, sport: 'soccer', awayTeamScore: 2, homeTeamScore: 1 }, { gameBoxScore: { periods: per([['1st', 1, 1], ['2nd', 0, 0], ['ET1', 1, 0]]) } }, 'soccer') === null
      && G0.regOnlyOf(g, { gameBoxScore: {} }, 'ncaam') === null);
    const mlb = G0.regOnlyOf({ ...g, sport: 'mlb', awayTeamScore: 5, homeTeamScore: 4 }, { gameBoxScore: { periods: per([...Array.from({ length: 9 }, (_, i) => [String(i + 1), i === 0 ? 4 : 0, i === 1 ? 4 : 0]), ['10', 1, 0], ['H', 9, 8], ['E', 0, 1]]) } }, 'mlb');
    check('…baseball\'s extra innings: the first nine innings (4-4), the hits and errors rows left out', mlb && mlb.game.awayTeamScore === 4 && mlb.game.homeTeamScore === 4 && mlb.stats.gameBoxScore.periods.length === 9, mlb && mlb.game);

    // the review end to end: GONZ 81 - 78 UCLA after overtime (70-70 at the end of regulation; the 2nd half 40-38)
    const st = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true, model: 'claude-sonnet-5-5' } };
    const start = Date.now() - 4 * 3600e3, end = start + 2.5 * 3600e3;
    const fin = { id: 79, sport: 'ncaam', status: 'closed', isClosed: true, isPostProcessed: true, period: 3, periodName: 'Final/OT', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 81, homeTeamScore: 78,
      awayTeamId: 1, homeTeamId: 2, awayTeam: { id: 1, key: 'GONZ', name: 'Bulldogs' }, homeTeam: { id: 2, key: 'UCLA', name: 'Bruins' }, dateTime: new Date(start).toISOString(), gameEndDateTime: new Date(end).toISOString() };
    const periods = per([['1st', 30, 32], ['2nd', 40, 38], ['OT', 11, 8]]);
    const fetched = [], methods = new Set();
    const f = async (url, init = {}) => { const u = new URL(url), p = u.pathname; fetched.push(p); methods.add(init.method || 'GET');
      const body = /\/light$/.test(p) ? { game: fin } : /\/stats$/.test(p) ? { playerBoxScores: [], gameBoxScore: { periods, teamBoxScores: [] } } : /^\/comments\//.test(p) ? { comments: [] } : {};
      return { status: 200, ok: true, headers: { get: () => null }, json: async () => body }; };
    let asked = '';
    const T = (market, pick, team, confidence = 70) => ({ market, pick, team, counts: 'score', confidence, reason: 'r' });
    const R = load(['gradeOne', 'wrappedFetch', 'getLearn', 'diag'], st, { fetch: f, win: XHR, setTimeout: quick,
      claude: body => { asked = String(body.system || '') + '\n' + body.messages.map(m => (typeof m.content === 'string' ? m.content : (m.content || []).map(c => c.text || '').join(''))).join('\n');
        return { picks: [
          { ref: 'T1', type: 'team', market: '2nd Half Total', pick: 'Under 83.5', confidence: 72, result: 'win', actual: '78 in the 2nd half' },
          { ref: 'T2', type: 'team', market: 'Spread', pick: 'UCLA +2.5', confidence: 68, result: 'win', actual: 'level after regulation' },
          { ref: 'T3', type: 'team', market: 'Total Points', pick: 'Under 170.5', confidence: 66, result: 'loss', actual: 'a misread' },
          { ref: 'T4', type: 'team', market: 'Total Points', pick: 'Over 150.5', confidence: 64, result: 'win', actual: '159' },
          { ref: 'T5', type: 'team', market: 'Total Points', pick: 'Over 145.5', confidence: 62, result: 'loss', actual: '140 in regulation' },
          { ref: 'T6', type: 'team', market: 'Total Points (no extra session)', pick: 'Under 149.5', confidence: 61, result: 'win', actual: '140' }],
          projections: [], misses: [{ ref: 'T5', pick: 'Over 145.5', flagged: 'no', underestimated: 'the slow 2nd half', reading: 'PACE & EFFICIENCY', add: 'FAST STARTS: how each side starts', chat: '' }], reads: [], summary: 's', playbook: [] }; } });
    await R.wrappedFetch('https://web.realapp.com/livefeed/all/feed', { headers: { 'real-request-token': 'dummy' } });
    fetched.length = 0; methods.clear();
    const key = 'pred:ncaam:79', names = { a: ['GONZ', 'Bulldogs'], h: ['UCLA', 'Bruins'] };
    st[key] = { at: start - 3600e3, kind: 'pre', sport: 'ncaam', label: 'GONZ @ UCLA', names, bar: 60, start: new Date(start).toISOString(), sections: ['GAME'],
      pred: { projected_points: { away: 60, home: 55 }, winner: { team: 'GONZ', win_probability: 55 }, team_picks: [T('2nd Half Total', 'Under 83.5', 'game', 72), T('Spread', 'UCLA +2.5', 'UCLA', 68), T('Total Points', 'Under 170.5', 'game', 66), T('Total Points', 'Over 150.5', 'game', 64), T('Total Points', 'Over 145.5', 'game', 62), T('Total Points (no extra session)', 'Under 149.5', 'game', 61)], player_props: [] } };
    const ok = await R.gradeOne(key, st[key]);
    const g2 = st[key].graded, P = ref => g2?.picks?.find(p => p.ref === ref);
    check('the review was told the overtime rule and saw the overtime row ("By period: … OT 11-8")', ok && /- Overtime \(the FINAL line/.test(asked) && /OT 11-8/.test(asked), asked.match(/By period:[^\n]*/)?.[0]);
    check('"2nd Half Total Under 83.5" — the review\'s win on regulation\'s 2nd half (78), Real\'s box with the overtime (97): the box\'s loss, counted (byBox "ot"), never left out',
      P('T1') && P('T1').result === 'loss' && P('T1').byBox === 'ot' && P('T1').overtime?.review === 'win' && !P('T1').disputed, P('T1'));
    check('…"UCLA +2.5" — a win level after regulation, lost by 3 after overtime: the box\'s loss, counted', P('T2') && P('T2').result === 'loss' && P('T2').byBox === 'ot' && !P('T2').disputed, P('T2'));
    check('…a disagreement overtime doesn\'t explain (Under 170.5: 159 is under either way; the review said loss) is still left out of the record', P('T3') && P('T3').disputed && P('T3').disputed.box === 'win', P('T3'));
    check('…a pick both read the same way untouched (Over 150.5 won)', P('T4') && P('T4').result === 'win' && !P('T4').byBox && !P('T4').disputed, P('T4'));
    check('1.43 review: a loss the box makes a win after overtime (Over 145.5: 140 in regulation, 159 with it) — counted as won, and its miss gone (never in the learner\'s misses, never under "Why the misses missed")', P('T5') && P('T5').result === 'win' && P('T5').byBox === 'ot' && !(g2.misses || []).some(m => m.ref === 'T5'), [P('T5'), g2.misses]);
    check('1.43 review: a market that names regulation in words the tracker doesn\'t read as such ("Total Points (no extra session) Under 149.5"; "Reg. Time" until 1.84.0, which reads it as regulation: 140, won) — never the box\'s result over the review\'s: left out as before', P('T6') && P('T6').result === 'win' && !P('T6').byBox && P('T6').disputed, P('T6'));
    const items = Object.values(R.diag.items || {});
    check('the problem log says it ("The review graded a pick without its overtime" ×3), and "graded two ways" only for the two left out',
      items.filter(x => x.kind === 'The review graded a pick without its overtime').reduce((n, x) => n + x.n, 0) === 3 && items.filter(x => x.kind === 'A pick was graded two ways').reduce((n, x) => n + x.n, 0) === 2, items.map(x => `${x.kind} ×${x.n}`));
    const bm = items.find(x => x.kind === 'Big miss on the total');
    check('"Big miss on the total" says when the game went to overtime, how far off regulation it was, and when that is inside the line the overtime was the miss (the user on GONZ @ UCLA: read with 6:11 left in the 2nd half, two overtimes after it)', bm && /projected 115\.0, final 159 — after overtime \(140 at the end of regulation: 25\.0 off on regulation — the overtime was the miss\)/.test(bm.detail), bm && bm.detail);
    const L = R.getLearn('ncaam');
    check('the learner counts what the box settled (the 2nd half\'s and the spread\'s losses, Over 145.5\'s win), the two left out never; no miss of a won pick in its asks', (L.rec?.spread?.l || 0) === 1 && (L.rec?.total?.w || 0) === 2 && !JSON.stringify(L.fix || {}).includes('FAST STARTS'), [L.rec, L.fix]);
    check('GET only to Real, no write', [...methods].every(m => m === 'GET'));
  }

  // ── 2. an in-game projection never below the score ──────────────────────────────────────────────────────────────────────────────
  {
    const reading = (pp, wt = 'GONZ') => ({ summary: 's', winner: { team: wt, win_probability: 60, projected_score: 'GONZ 71 - UCLA 70' }, projected_points: pp, player_projections: [], poll_picks: [], key_factors: [], risks: [], period_points: [], team_stats: [], market_reads: [] });
    const run = async (pp, game, model = null, sport = 'ncaam', wt = 'GONZ') => {
      const S = load(['askClaude', 'diag'], { settings: { minConf: 60, apiKey: 'sk-ant-test', model: 'claude-sonnet-5-5' } },
        { claude: body => (/"team_picks"/.test(JSON.stringify(body.output_config || body.tools || body.response_format || '')) || /# THE READING/.test(JSON.stringify(body.messages)) ? { team_picks: [], player_props: [] } : reading(pp, wt)) });
      const res = await S.askClaude('brief', '', '', true, sport, () => {}, [], model, [], null, { game, names: { a: ['GONZ', 'Bulldogs'], h: ['UCLA', 'Bruins'] } });
      return { pred: res.pred, items: Object.values(S.diag.items || {}) };
    };
    const ot = { id: 79, sport: 'ncaam', status: 'inprogress', period: 3, periodName: 'OT', timeRemainingMinutes: 4, timeRemainingSeconds: 10, awayTeamScore: 75, homeTeamScore: 73, awayTeamId: 1, homeTeamId: 2 };
    const a = await run({ away: 71, home: 70 }, ot);
    const pa = +a.pred.projected_points.away, ph = +a.pred.projected_points.home;
    check('the report\'s case: 75-73 in overtime with 4:10 left, Claude projecting 71-70 (a regulation number) — raised to the score plus what is left of the overtime at the usual rate (4:10 at ~75 a side over 40 minutes: ~7.8 a side; 72.5 before the remaster): never below the score',
      Math.abs(pa - 82.8) < 0.06 && Math.abs(ph - 80.8) < 0.06, a.pred.projected_points);
    check('…Claude\'s numbers kept (below_score), the winner\'s projected score follows, the problem log says it once', a.pred.below_score?.away === 71 && a.pred.below_score?.home === 70 && /^GONZ 83 - UCLA 81$/.test(a.pred.winner.projected_score)
      && a.items.some(x => x.kind === 'An in-game projection was below the score' && /\(in overtime\)/.test(x.detail)), [a.pred.winner.projected_score, a.items.map(x => x.kind)]);
    const m = await run({ away: 71, home: 70 }, ot, { live: { sc: [75, 73], a: 83.2, h: 80.9, final: 164.1 }, pre: { a: 70, h: 72, final: 142 }, keys: ['GONZ', 'UCLA'] });
    check('…where the scoring model has this very score, its own final for the side (never the blend that sat under the score)', m.pred.projected_points.away >= 75 && m.pred.projected_points.home >= 73, m.pred.projected_points);
    const fine = await run({ away: 84, home: 80 }, ot);
    check('…a projection at or above the score is left as it is (no note)', fine.pred.projected_points.away === 84 && fine.pred.projected_points.home === 80 && !fine.pred.below_score && !fine.items.some(x => x.kind === 'An in-game projection was below the score'), fine.pred.projected_points);
    const one = await run({ away: 80, home: 70 }, ot);
    check('…only the side under its score moves (UCLA 70 → over 73; GONZ 80 kept)', one.pred.projected_points.away === 80 && one.pred.projected_points.home > 73, one.pred.projected_points);
    const nfl = await run({ away: 17, home: 20 }, { id: 5, sport: 'nfl', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 7, timeRemainingSeconds: 30, awayTeamScore: 21, homeTeamScore: 17, awayTeamId: 1, homeTeamId: 2 }, null, 'nfl');
    check('…every team sport: an NFL reading projecting 17 for a side with 21 already — raised above 21', nfl.pred.projected_points.away > 21 && nfl.pred.projected_points.home === 20, nfl.pred.projected_points);
    const flip = await run({ away: 17, home: 20 }, { id: 5, sport: 'nfl', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 7, timeRemainingSeconds: 30, awayTeamScore: 21, homeTeamScore: 17, awayTeamId: 1, homeTeamId: 2 }, null, 'nfl', 'UCLA');
    check('1.43 review: …the raise put GONZ (away) ahead of UCLA, whom Claude had winning at 60% — the winner follows the projection (GONZ, its chance from the projected score, 50–99), Claude\'s kept in below_score; the projected score agrees with it',
      flip.pred.winner.team === 'GONZ' && flip.pred.winner.win_probability >= 50 && flip.pred.winner.win_probability <= 99 && flip.pred.below_score?.winner?.team === 'UCLA' && flip.pred.below_score?.winner?.win_probability === 60 && /^GONZ \d+ - UCLA 20$/.test(flip.pred.winner.projected_score), [flip.pred.winner, flip.pred.below_score]);
    const soc = await run({ away: 0.9, home: 1.1 }, { id: 3, sport: 'soccer', status: 'inprogress', period: 2, periodName: '2nd half', timeRemainingMinutes: 80, timeRemainingSeconds: 0, awayTeamScore: 1, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2 }, null, 'soccer', 'UCLA');
    check('1.43 re-review: soccer — a raise that puts the other side a fraction of a goal ahead (1-1 at 80\') never makes it the winner (the 3-way result: a draw ~78%): Claude\'s winner kept', soc.pred.winner.team === 'UCLA' && soc.pred.winner.win_probability === 60 && !soc.pred.below_score?.winner, [soc.pred.projected_points, soc.pred.winner]);
    const kept = await run({ away: 71, home: 80 }, ot);
    check('…a raise that leaves the projected leader where Claude had it keeps Claude\'s winner and chance', kept.pred.winner.team === 'GONZ' && kept.pred.winner.win_probability === 60 && !kept.pred.below_score?.winner, [kept.pred.projected_points, kept.pred.winner]);
    const et = await run({ away: 1.9, home: 1.2 }, { id: 3, sport: 'soccer', status: 'inprogress', period: 3, periodName: '1st ET', timeRemainingMinutes: 100, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2 }, null, 'soccer');
    check('1.43 review: soccer in extra time — its projection is the 90 minutes\', its clock counts up: no floor there', et.pred.projected_points.away === 1.9 && !et.pred.below_score, et.pred.projected_points);
    const s90 = await run({ away: 1.6, home: 1.2 }, { id: 3, sport: 'soccer', status: 'inprogress', period: 2, periodName: '2nd half', timeRemainingMinutes: 60, timeRemainingSeconds: 0, awayTeamScore: 2, homeTeamScore: 1, awayTeamId: 1, homeTeamId: 2 }, null, 'soccer');
    check('…soccer in its 90 minutes: raised over the score by the usual rate over the 30 minutes left (2 + 1.35 × 1/3 ≈ 2.45)', Math.abs(s90.pred.projected_points.away - 2.45) < 0.02 && s90.pred.projected_points.home === 1.2, s90.pred.projected_points);
  }
  done();
})();
