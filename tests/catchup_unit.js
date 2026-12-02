// 1.21.1: the game doesn't wait for the reading. IND @ CLE, Dec 2 2026: a reading of the 2nd quarter came back and, ten seconds in, six
// of its picks sat in the "slipped into the red" box — IND had gone on an 8-0 run (22-33 → 28-33) and Siakam had hit his second three
// while Claude was reading. The picks were priced for the score when the data was read. Now, once the reading is ready, Real is read
// again and each pick the game went against comes down to where it stands at that moment (its stamp with it), so the panel opens on
// numbers that are true when you see them and nothing "slips" before you've seen it. Fixtures are shaped like Real's NBA responses.
const { load, check, done } = require('./_script');
const store = { settings: { minConf: 60, learn: true, apiKey: 'sk-ant-test', dailyBudget: 50, auto: true } };
const S = load(['catchUp', 'stampLive0', 'tagBets', 'liveOf', 'slipOf', 'trackPick', 'cur', 'sorted', 'fracLeftRaw', 'predHtml', 'view', 'shownConf'], store);
const sv = o => Object.entries(o).map(([label, value]) => ({ label, value }));
const names = { a: ['IND', 'Indiana', 'Pacers'], h: ['CLE', 'Cleveland', 'Cavaliers'] };
const G = (a, h, min, sec, more = {}) => ({ id: 77, sport: 'nba', status: 'inprogress', period: 2, periodName: '2nd', timeRemainingMinutes: min, timeRemainingSeconds: sec, awayTeamScore: a, homeTeamScore: h, awayTeamId: 1, homeTeamId: 2, ...more });
const pl = (teamId, first, last, stats) => ({ teamId, playerId: first + last, player: { firstName: first, lastName: last }, statValues: sv(stats) });
const box = (siakam3, allenReb) => [pl(1, 'Pascal', 'Siakam', { min: 15, pts: 11 + (siakam3 - 1) * 3, reb: 3, '3fg': `${siakam3}/${siakam3 + 2}` }), pl(2, 'Jarrett', 'Allen', { min: 14, pts: 8, reb: allenReb, '3fg': '0/0' }),
  pl(1, 'A', 'B', { min: 10, pts: 4, reb: 1 }), pl(2, 'C', 'D', { min: 10, pts: 6, reb: 2 })];
const T = (market, pick, confidence, more = {}) => ({ market, pick, confidence, reason: 'r', ...more });
const P = (player, market, line, pick, projection, confidence, more = {}) => ({ player, market, line, pick, projection, confidence, range_low: projection * 0.5, range_high: projection * 1.6, reason: 'r', ...more });

(async () => {
  // the reading: made at 22-33 with 10:32 left in the 2nd quarter (the data's moment)
  const S0 = G(22, 33, 10, 32), box0 = box(1, 6);
  S.cur.liveBox = box0; S.cur.liveTeamBox = null; S.cur.livePeriods = [{ label: '1st', awayTeamScore: 20, homeTeamScore: 31 }]; S.cur.sport = 'nba'; S.cur.key = 'nba:77';
  const rec = { at: Date.now(), kind: 'live', sport: 'nba', names, label: 'IND @ CLE', frac: +S.fracLeftRaw(S0, 'nba').toFixed(3), fracRaw: +S.fracLeftRaw(S0, 'nba').toFixed(4), live: { away: 22, home: 33, period: '2nd', pnum: 2, clock: '10:32' },
    pred: { projected_points: { away: 104, home: 118 }, team_picks: [
      T('1st Half Spread (own line)', 'CLE -7.5', 73, { team: 'CLE', counts: 'score' }), T('Spread', 'CLE -7.5', 66, { team: 'CLE', counts: 'score' }), T('Moneyline', 'CLE', 76, { team: 'CLE', counts: 'score' }),
      T('Total Points', 'Under 228.5', 70, { team: 'game', counts: 'score' }), T('IND Team Total (own line)', 'Over 98.5', 62, { team: 'IND', counts: 'score' })],
    player_props: [P('Pascal Siakam', 'Made Threes', '2.5', 'under', 2.2, 66, { at0: 1 }), P('Jarrett Allen', 'Rebounds', '10.5', 'under', 9.5, 62, { at0: 6 }),
      P('Pascal Siakam', 'Points', '12.5', 'over', 19, 70, { at0: 11 }), P('Pascal Siakam', 'Points', '20.5', 'over', 19, 52, { at0: 11, alt_line: 'Over 13.5', alt_confidence: 80 })] } };
  S.tagBets(rec.pred, names, 'nba'); S.stampLive0(rec.pred, rec, S0, box0);
  S.cur.data = rec; S.cur.preds = { pre: null, live: rec, half: null, live2: null };
  const rows = () => [...rec.pred.team_picks.map(t => [t, false]), ...rec.pred.player_props.map(t => [t, true])];
  S.cur.game = S0;
  check('at the data\'s moment every pick shows its when-made %', rows().every(([t, ip]) => Math.round(S.liveOf(t, ip, rec).p * 100) === Math.round(S.shownConf(t))), rows().map(([t, ip]) => [S.shownConf(t), Math.round(S.liveOf(t, ip, rec).p * 100)]));
  // while Claude was reading: an 8-0 run and Siakam's second three — what 1.21.0 showed the moment the reading appeared
  const S1 = G(28, 33, 9, 42), box1 = box(2, 7);
  S.cur.game = S1; S.cur.liveBox = box1;
  const slippedBefore = rows().filter(([t, ip]) => S.slipOf(t, S.liveOf(t, ip, rec))).map(([t]) => t.market);
  check('without the catch-up (1.21.0): picks sit in the slipped box the moment the reading appears', slippedBefore.length >= 2, slippedBefore);
  // the catch-up: Real read once more when the reading is ready
  const before = rec.pred.team_picks.map(t => t.confidence).concat(rec.pred.player_props.map(t => t.confidence));
  const out = S.catchUp(rec.pred, rec, S1, box1);
  const slippedAfter = rows().filter(([t, ip]) => S.slipOf(t, S.liveOf(t, ip, rec))).map(([t]) => t.market);
  check('with it, nothing has slipped when you first see the reading', slippedAfter.length === 0 && out.lowered >= 2, { lowered: out.lowered, slipped: slippedAfter });
  check('…each pick the run and the three went against now shows its chance at that moment — the live % IS the shown % (and none is below it)', rows().every(([t, ip]) => (t.cut ? Math.abs(S.liveOf(t, ip, rec).p * 100 - S.shownConf(t)) <= 1.5 : S.liveOf(t, ip, rec).p * 100 >= S.shownConf(t) - 3)), rows().map(([t, ip]) => [t.market, S.shownConf(t), +(S.liveOf(t, ip, rec).p * 100).toFixed(1)]));
  const sia = rec.pred.player_props[0], spr = rec.pred.team_picks[0];
  { const pts = rec.pred.player_props.filter(t => t.market === 'Points'), p20 = pts.find(t => t.line === '20.5');
    check('a pick the game settled while it was being read is left out (Siakam Over 12.5 points: 11 → 14) — nothing to bet on any more', out.gone === 1 && pts.length === 1 && !!p20, { gone: out.gone, left: pts.map(t => t.line) });
    check('…and a safer line it settled is cleared (Over 13.5 points), the main line kept (Over 20.5)', !!p20 && p20.alt_line === '' && p20.alt_confidence === 0 && !p20.alt_bet && p20.confidence === 52, p20 && [p20.alt_line, p20.alt_confidence, p20.confidence]); }
  check('…the lowered ones say so ("Lowered from 66%" — the game moved), and keep Claude\'s own number for the learner', sia.cut?.why === 'moved' && sia.cut.from === 66 && sia.raw_confidence === 66 && sia.confidence < 66 && spr.cut?.why === 'moved' && spr.raw_confidence === 73, { siakam: [sia.confidence, sia.cut], spread: [spr.confidence, spr.cut] });
  check('…the 8-0 run went against the Under too (6 points in 50 seconds): it comes down a little', rec.pred.team_picks[3].confidence < 70 && rec.pred.team_picks[3].cut?.why === 'moved', rec.pred.team_picks[3].confidence);
  check('…and a pick the game moved for (IND\'s own total, Over 98.5) keeps its number — its live % is simply higher', rec.pred.team_picks[4].confidence === 62 && !rec.pred.team_picks[4].cut && S.liveOf(rec.pred.team_picks[4], false, rec).p * 100 > 62, [rec.pred.team_picks[4].confidence, Math.round(S.liveOf(rec.pred.team_picks[4], false, rec).p * 100)]);
  check('…and the ones now under the bar leave the pick list (to the watch list), not the reading', !S.sorted(rec.pred.team_picks).show.some(t => /1st Half Spread/.test(t.market)) && rec.pred.team_picks.some(t => /1st Half Spread/.test(t.market)));
  // then the game goes on as usual: from here the live % moves with it
  S.cur.game = G(28, 41, 8, 30); S.cur.liveBox = box(2, 9);
  const cle = S.liveOf(rec.pred.team_picks[1], false, rec);
  check('…and from there it moves with the game (CLE back up 13: the spread climbs from where it was shown)', cle.p * 100 > S.shownConf(rec.pred.team_picks[1]) + 5, { shown: S.shownConf(rec.pred.team_picks[1]), now: Math.round(cle.p * 100) });
  // the panel says it once, on the reading it happened to
  rec.caughtUp = { then: '22-33', now: '28-33', lowered: out.lowered, gone: 0, at: Date.now() };
  S.cur.game = S1; S.cur.liveBox = box1; S.cur.phase = 'done'; S.view.tab = 'team';
  const txt = String(S.predHtml()).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('the panel says the game moved while the reading was being made, and what that did', /The game moved on while this reading was being made \(22-33 → 28-33\)\. \d+ picks it went against are shown at their chance now/.test(txt) && !/slipped into the red/.test(txt), (txt.match(/The game moved on[^.]*\.[^.]*\./) || [''])[0]);
  done();
})().catch(e => { console.log('WRONG crashed: ' + (e && e.stack || e)); process.exitCode = 1; });
