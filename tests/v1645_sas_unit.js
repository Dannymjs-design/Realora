// 1.64.5 — what the SAS @ CLE watch of Dec 15 found. Made-up fixtures in the shape of that game; every check fails on 1.64.4.
//   node tests/v1645_sas_unit.js
'use strict';
process.env.TZ = 'UTC';
const { load, check, done } = require('./_script');
const { mkLive } = require('./_cc146');
const names = { a: ['SAS', 'San Antonio Spurs', 'San Antonio', 'Spurs'], h: ['CLE', 'Cleveland Cavaliers', 'Cleveland', 'Cavaliers'] };

{ // a part already over when a reading is made is no pick (the halftime look kept the 1st half's moneyline as a 95% "won")
  const S = load(['dropSettled', 'markClosing']);
  const g = (o = {}) => ({ id: 24243, sport: 'nba', status: 'inprogress', isClosed: false, period: 2, periodName: 'Half', timeRemainingMinutes: 0, timeRemainingSeconds: 0, awayTeamScore: 65, homeTeamScore: 59, awayTeam: { key: 'SAS', name: 'Spurs' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, ...o });
  const T = (market, pick) => ({ market, pick, confidence: 95, team: 'game', counts: 'score' });
  const mk = () => ({ team_picks: [T('1st Half Total', 'Under 127.5'), T('1st Half Spread', 'SAS +2.5'), T('1st Half Moneyline', 'SAS'), T('2nd Quarter Total', 'Over 53.5'), T('3rd Quarter Total', 'Over 54.5'), T('Total Points', 'Over 223.5')],
    player_props: [{ player: 'Dev Vass', market: '1st Half Points', pick: 'over', line: 5.5, confidence: 90 }, { player: 'Dev Vass', market: 'Points', pick: 'over', line: 12.5, confidence: 88 }] });
  const left = (pred, game, sport = 'nba', f = 0.5) => { S.dropSettled(pred, game, names, sport, f); S.markClosing(pred, sport, { sport, names, live: { away: +game.awayTeamScore, home: +game.homeTeamScore } }, f); return [...pred.team_picks.filter(t => !t.closing).map(t => `${t.market} ${t.pick}`), ...pred.player_props.filter(t => !t.closing).map(t => `${t.player} ${t.market}`)]; };
  const out = left(mk(), g());
  check('at the half: picks on the 1st half and the 2nd quarter are no picks; the 3rd quarter, the game and his points stay', !out.some(x => /1st Half|2nd Quarter/.test(x)) && out.includes('3rd Quarter Total Over 54.5') && out.includes('Total Points Over 223.5') && out.includes('Dev Vass Points'), out);
  const p2 = mk(); S.dropSettled(p2, g({ periodName: '2', timeRemainingMinutes: 3, timeRemainingSeconds: 10 }), names, 'nba', 0.5 + 190 / 2880);
  check('…in the 2nd quarter with 3:10 left, none of them is dropped (a closing part is markClosing\'s, as before)', p2.team_picks.length === 6 && p2.player_props.length === 2, p2.team_picks.map(t => t.market));
  const S2 = { team_picks: [{ market: '1st Half Total Goals', pick: 'Over 1.5', confidence: 80, team: 'game', counts: 'score' }, { market: '1st Half Result', pick: 'Draw', confidence: 70, team: 'game', counts: 'score' }], player_props: [] };
  S.dropSettled(S2, { id: 9, sport: 'soccer', status: 'inprogress', period: 1, periodName: '1', timeRemainingMinutes: 47, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 }, names, 'soccer', 0.5);
  check('…soccer in the 1st half\'s added time (47\'): its 1st-half picks stay', S2.team_picks.length === 2, S2.team_picks.map(t => t.market));
  const S3 = { team_picks: [{ market: '1st Half Total Goals', pick: 'Over 1.5', confidence: 80, team: 'game', counts: 'score' }], player_props: [] };
  S.dropSettled(S3, { id: 9, sport: 'soccer', status: 'inprogress', period: 1, periodName: 'Half Time', timeRemainingMinutes: 45, timeRemainingSeconds: 0, awayTeamScore: 0, homeTeamScore: 0 }, names, 'soccer', 0.5);
  check('…soccer at Half Time: they go', S3.team_picks.length === 0, S3.team_picks.map(t => t.market));
  const S4 = mk(); S.dropSettled(S4, g({ status: 'scheduled', period: 0, periodName: '' }), names, 'nba', null);
  check('…a pre-game reading loses nothing', S4.team_picks.length === 6 && S4.player_props.length === 2);
}

{ // a reading made again after late news says so on its head, and who
  const S = load(['predHtml', 'cur', 'view'], { settings: { minConf: 60, auto: true, learn: true, dailyBudget: 3 } });
  const rec = { at: Date.now() - 2 * 60000, ver: 'test', kind: 'pre', sport: 'nba', label: 'SAS @ CLE', names, frac: 1, fracRaw: 1, bar: 60, live: null, model: 'claude-sonnet-5-5', cost: 0.25, lnRead: ['Dy Harp out'],
    pred: { summary: 'SAS.', winner: { team: 'SAS', win_probability: 64, projected_score: 'SAS 117 - CLE 113' }, projected_points: { away: 117, home: 113 },
      team_picks: [{ market: 'Moneyline', pick: 'SAS', confidence: 64, team: 'SAS', counts: 'score', reason: 'r', against: 'a' }], player_props: [], player_projections: [], poll_picks: [], key_factors: ['k'], risks: ['r'] } };
  Object.assign(S.cur, { data: rec, preds: { pre: rec, live: null, half: null, live2: null }, game: null, sport: 'nba', phase: 'done' }); S.view.tab = 'team';
  const txt = S.predHtml().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('the head: "Read again after late news (Dy Harp out)"', /Read again after late news \(Dy Harp out\)/.test(txt), (txt.match(/.{0,40}late news.{0,40}/) || [''])[0]);
  S.view.tab = 'polls'; const pt = S.predHtml().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('the Polls tab with no poll pick: never "No polls on this game yet" (Real had two read) — no poll picks in this reading', !/No polls on this game yet/.test(pt) && /No poll picks in this reading/.test(pt), (pt.match(/No poll[^.]*\./) || [''])[0]);
}

{ // a race the panel saw settled stays settled when Real's minute frames have both sides past N at once
  const T = load(['trackPick', 'cur', 'frSee'], { settings: { minConf: 60 } });
  const g = (a, h, m, s) => ({ id: 24243, sport: 'nba', season: 2027, status: 'inprogress', isClosed: false, period: 1, periodName: '1', timeRemainingMinutes: m, timeRemainingSeconds: s, awayTeamScore: a, homeTeamScore: h, awayTeamId: 24, homeTeamId: 12, awayTeam: { key: 'SAS', name: 'Spurs' }, homeTeam: { key: 'CLE', name: 'Cavaliers' }, dateTime: new Date(Date.now() - 3600e3).toISOString() });
  const rec = { sport: 'nba', label: 'SAS @ CLE', kind: 'pre', at: Date.now() - 2 * 3600e3, frac: 1, fracRaw: 1, names, pred: { projected_points: { away: 117, home: 113 }, team_picks: [], player_props: [] } };
  const race = { market: 'Race to 20 Points', pick: 'SAS', team: 'SAS', counts: 'score', confidence: 65, reason: '' };
  const tp = (gm, here = true) => { Object.assign(T.cur, { game: here ? gm : null, sport: 'nba', key: 'nba:24243', livePeriods: null, liveBox: [], liveTeamBox: [], liveInjuries: [], liveStats: null }); return T.trackPick(race, false, rec, gm, []); };
  const frames = [[0, 0, 0], [0.042, 4, 3], [0.083, 11, 16], [0.125, 17, 18], [0.146, 20, 20], [0.167, 22, 22], [0.188, 24, 24]];
  const a = tp(g(20, 18, 5, 48));
  T.frSee(24243, { stats: { differential: { scrubFrames: frames.map(([x, a2, h2]) => ({ x: x.toFixed(3), awayScore: a2, homeScore: h2 })) } } });
  const b = tp(g(24, 24, 3, 28));
  check('seen at 20-18, then 24-24 with Real\'s minute frame at 20-20: still won, "seen at 20-18"', a && a.done === 'won' && b && b.done === 'won' && /seen at 20-18/.test(b.txt), b && b.txt);
  const T2 = load(['trackPick', 'cur', 'frSee'], { settings: { minConf: 60 } });
  Object.assign(T2.cur, { game: null, sport: 'nba', key: '', livePeriods: null, liveBox: [], liveTeamBox: [], liveInjuries: [], liveStats: null });
  T2.trackPick(race, false, rec, g(20, 18, 5, 48), []); const c = T2.trackPick(race, false, rec, g(24, 24, 3, 28), []);
  check('…a game not on screen (a score only priced) is no sighting: left to the review as before', c == null, c);
}

{ // the halftime watch lists one bet once
  const S = load(['watchHtml', 'cur', 'view', 'tagBets'], { settings: { minConf: 60, auto: true, learn: true } });
  const P = (market, line, pick, confidence, more = {}) => ({ player: 'Dev Vass', team: 'SAS', market, line, pick, confidence, projection: 2.6, reason: 'r', against: 'a', ...more });
  const list = [P('Threes', '2.5', 'over', 46, { alt_line: 'Over 0.5', alt_confidence: 89 }), P('3+ Threes', '3+', 'over', 52), P('Rebounds', '4.5', 'over', 50)];
  const rec = { at: Date.now(), kind: 'pre', sport: 'nba', names, pred: { team_picks: [], player_props: list, player_projections: [] } };
  S.tagBets(rec.pred, names, 'nba'); // (review of 1.64.5: rows fold by the bet tagBets put on them, as every saved reading's picks carry)
  Object.assign(S.cur, { data: rec, preds: { pre: rec }, game: null, sport: 'nba' }); S.view.tab = 'props';
  const txt = S.watchHtml(list, true, 'promise').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  check('"Threes Over 2.5" and "3+ Threes" — one bet — listed once; the rebounds line still there', (txt.match(/Threes/g) || []).length === 1 && /Rebounds/.test(txt), txt.slice(0, 260));
}

{ // a player Real lists twice: his position once on the INJURIES line
  const S = load(['brief']);
  const d = structuredClone(mkLive(1, 12, [0, 0], 0)); d.game.status = 'scheduled'; d.live = false;
  d.players.players.push({ id: 20003392, teamId: 22, firstName: 'Naq', lastName: 'Tomm', position: 'PF', injuryStatus: 'Out', injuryBodyPart: 'Back' }, { id: 1641772, teamId: 22, firstName: 'Naq', lastName: 'Tomm', position: 'F', injuryStatus: 'Active' });
  const b = S.brief(d), txt = typeof b === 'string' ? b : String(b?.text || '');
  check('"Naq Tomm (PF): Out — Back", never "(PF) (PF)"', /Tomm \(PF\): Out — Back/.test(txt) && !/\(PF\) \(PF\)/.test(txt), (txt.match(/^.*Tomm.*$/m) || [''])[0]);
}
done();
