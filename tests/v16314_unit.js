// 1.63.14 — the v1.63.13 problem report (BOS @ CAR, NHL, in the 3rd):
//   §1 "Pick the live tracker can't read" — nhl "CAR Power-Play Goal" · No, and "Live tracker skips part-game markets" — "Goal in 3rd
//      Period": a yes / no question with no number ("is there a goal" — the game's, a side's, a part's, a power-play goal, baseball's run
//      in the 1st inning) is that count's Over / Under 0.5 for the tracker (ynAnyGoal), only where nothing else reads the question.
//   §2 "Kalshi's live game data had no clock the panel could read … couldn't read: no time stamp ×30": an answer with no stamp of its own
//      is dated by its own Date header; with neither, set aside as before. Made-up answers in the shape of Kalshi's public API, written
//      here by hand (invented teams, ids f1c7…, clocks, scores) — no Kalshi answer is kept in the project.
//   node tests/v16314_unit.js   (FILE=path to run the checks against another build)
const { load, check, done } = require('./_script');
const FILE = process.env.FILE || null, opt = FILE ? { file: FILE } : {};

// ============ 1. yes / no "is there a goal" questions ============
{
  let Q = null; try { Q = load(['trackPick', 'cur'], {}, opt); } catch (e) { check('loads', false, String(e)); }
  const T = [{ id: 1, key: 'BOS', name: 'Bruins' }, { id: 2, key: 'CAR', name: 'Hurricanes' }];
  const g = { id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period: 3, periodName: '3rd', timeRemainingMinutes: 19, timeRemainingSeconds: 34, awayTeamScore: 1, homeTeamScore: 3, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
  const rec = { sport: 'nhl', live: { away: 1, home: 3, period: '3rd', pnum: 3, clock: '19:34' }, at: Date.now() - 60e3, names: { a: ['BOS', 'Bruins', 'Boston'], h: ['CAR', 'Hurricanes', 'Carolina'] }, frac: 0.33, fracRaw: 0.33, label: 'BOS @ CAR', pred: { projected_points: { away: 1.9, home: 3.9 }, period_points: [], winner: { team: 'CAR', win_probability: 90 }, team_picks: [], player_props: [] } };
  // Real's live team box as the report listed it (sog, hits, fo%, pim, pp%, ppo, blks, tka, gva)
  const box = (ppA, ppoA, ppH, ppoH) => [{ teamId: 1, statValues: [['sog', 20], ['hits', 18], ['fo%', 48], ['pim', 6], ['pp%', ppA], ['ppo', ppoA], ['blks', 9], ['tka', 4], ['gva', 7]].map(([label, v]) => ({ label, value: String(v) })) },
    { teamId: 2, statValues: [['sog', 25], ['hits', 15], ['fo%', 52], ['pim', 4], ['pp%', ppH], ['ppo', ppoH], ['blks', 11], ['tka', 6], ['gva', 5]].map(([label, v]) => ({ label, value: String(v) })) }];
  const per = [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 2 }, { label: '3rd', sequence: 3, awayTeamScore: 0, homeTeamScore: 0 }];
  const tr = (x, tb = box(0, 2, 0, 3), gm = g, p = per) => { if (!Q) return null; Object.assign(Q.cur, { game: gm, livePeriods: p, liveBox: [], liveTeamBox: tb, boxAt: Date.now(), key: 'nhl:77', finalBox: null, sport: 'nhl' }); try { return Q.trackPick({ confidence: 70, reason: 'r', ...x }, false, rec, gm, []); } catch (e) { return { err: String(e) }; } };
  const ppNo = tr({ market: 'CAR Power-Play Goal', pick: 'No', team: 'CAR', counts: 'score' });
  check('the report\'s "CAR Power-Play Goal" · No is followed: CAR\'s power-play goals Under 0.5 (none of 3 power plays scored yet)', ppNo && Number.isFinite(ppNo.p) && !ppNo.done && ppNo.p > 0.6 && /power play goal/.test(String(ppNo.txt)), ppNo && (ppNo.txt || ppNo.err));
  const ppYes = tr({ market: 'CAR Power-Play Goal', pick: 'Yes' });
  check('…its Yes is the other side of the same count (the two add to 1)', ppYes && ppNo && Math.abs(ppYes.p + ppNo.p - 1) < 1e-9, [ppYes && ppYes.p, ppNo && ppNo.p]);
  const ppWon = tr({ market: 'CAR Power-Play Goal', pick: 'Yes' }, box(0, 2, 33.3, 3));
  check('…one of CAR\'s 3 power plays scored (pp% 33.3): the Yes is won, by Real\'s power-play count — not by CAR\'s 3 goals before it', ppWon && ppWon.done === 'won' && /power play goal/.test(String(ppWon.txt)), ppWon && ppWon.txt);
  const ppGame = tr({ market: 'Power Play Goal', pick: 'Yes', team: 'game' });
  check('…"Power Play Goal" · Yes with no side: both sides\' power-play goals Over 0.5', ppGame && Number.isFinite(ppGame.p) && !ppGame.done && /power play goal/.test(String(ppGame.txt)), ppGame && (ppGame.txt || ppGame.err));
  const p3 = tr({ market: 'Goal in 3rd Period', pick: 'Yes', team: 'game', counts: 'score' }), p3n = tr({ market: 'Goal in 3rd Period', pick: 'No' });
  check('the report\'s "Goal in 3rd Period" · Yes is followed: the 3rd period\'s goals Over 0.5 (0 so far, ~20 min of it left)', p3 && Number.isFinite(p3.p) && !p3.done && /3rd period/.test(String(p3.txt)) && p3.p > 0.6, p3 && (p3.txt || p3.err));
  check('…its No: the 3rd period\'s Under 0.5 (the two add to 1)', p3n && p3 && Math.abs(p3.p + p3n.p - 1) < 1e-9, [p3n && p3n.p, p3 && p3.p]);
  const per3 = per.map((r, i) => (i === 2 ? { ...r, homeTeamScore: 1 } : r)), g3 = { ...g, homeTeamScore: 4, timeRemainingMinutes: 12 };
  const p3w = tr({ market: 'Goal in 3rd Period', pick: 'Yes' }, box(0, 2, 0, 3), g3, per3), p3l = tr({ market: 'Will there be a goal in the 3rd period?', pick: 'No' }, box(0, 2, 0, 3), g3, per3);
  check('…a goal in the 3rd: "Goal in 3rd Period" · Yes won, "Will there be a goal in the 3rd period?" · No lost', p3w && p3w.done === 'won' && p3l && p3l.done === 'lost', [p3w && p3w.done, p3l && p3l.done]);
  const s3 = tr({ market: 'CAR Goal in 3rd Period', pick: 'Yes' });
  check('…a side\'s goal in a period: CAR\'s 3rd-period goals Over 0.5', s3 && Number.isFinite(s3.p) && !s3.done && /3rd period/.test(String(s3.txt)) && s3.p < p3.p, s3 && (s3.txt || s3.err));
  // review of 1.63.14: a power-play goal worded "to score" — the "to score" reading answered first and won it on CAR's goals
  const tsY = tr({ market: 'CAR to Score a Power Play Goal', pick: 'Yes' }), tsN = tr({ market: 'CAR to score a power-play goal', pick: 'No' }), wl = tr({ market: 'Will CAR score a power play goal?', pick: 'No' });
  check('review: "CAR to Score a Power Play Goal" · Yes / No and "Will CAR score a power play goal?" · No are CAR\'s power-play count (none of 3 scored: open) — never "won" on CAR\'s 3 goals', [tsY, tsN, wl].every(x => x && !x.done && /power play goal/.test(String(x.txt))), [tsY, tsN, wl].map(x => x && `${x.done || ''} ${x.txt || x.err}`));
}
{
  // what the new reading leaves alone
  let Y = null; try { Y = load(['ynAnyGoal'], {}, opt); } catch (e) { check('ynAnyGoal is there', false, String(e)); }
  const N = { a: ['BOS', 'Bruins', 'Boston'], h: ['CAR', 'Hurricanes', 'Carolina'] }, S = { a: ['FUL', 'Fulham'], h: ['TOT', 'Tottenham', 'Spurs'] };
  const yn = (m, pk, names = N, sp = 'nhl') => { try { return Y ? Y.ynAnyGoal({ market: m, pick: pk }, names, sp) : undefined; } catch (e) { return { err: String(e) }; } };
  const left = [['First Goal', 'Yes'], ['Next Goal', 'Yes'], ['Last Goal', 'No'], ['Goal in Both Halves', 'Yes', S, 'soccer'], ['Goal in Overtime', 'Yes'], ['Power Play Goal in 3rd Period', 'Yes'], ['Aho Goal', 'Yes'],
    ['Over 5.5 Goals', 'Yes'], ['CAR to Win', 'Yes'], ['To Score', 'Yes'], ['Goal in 3rd Period', 'CAR'], ['Goal in 3rd Quarter', 'Yes', { a: ['BOS'], h: ['DAL'] }, 'nba'], ['Goal in 1st Inning', 'Yes', N, 'mlb'], ['Short-handed Goal', 'Yes']];
  const bad = left.filter(([m, pk, nm, sp]) => yn(m, pk, nm, sp) !== null).map(x => x[0]);
  check('never read as one: first / next / last goal, both halves, overtime, a power-play goal in a period (Real counts the whole game\'s), a player\'s name, a number, a win, "to score" with no side, a side as the answer, basketball, a "goal" in baseball, a short-handed goal', Y && !bad.length, bad);
  const r = [yn('Goal in 3rd Period', 'Yes'), yn('CAR Power-Play Goal', 'No'), yn('Goal in 2nd Half', 'No', S, 'soccer'), yn('NRFI', 'Yes', { a: ['NYY'], h: ['BOS'] }, 'mlb'), yn('Run in the 1st inning?', 'Yes', { a: ['NYY'], h: ['BOS'] }, 'mlb')];
  check('read as: "Goal in 3rd Period" · Yes → 3rd Period Total Goals Over 0.5; "CAR Power-Play Goal" · No → CAR Power Play Goals Under 0.5; soccer "Goal in 2nd Half" · No → its Under 0.5; NRFI · Yes → the 1st inning\'s Under 0.5; "Run in the 1st inning?" · Yes → its Over 0.5',
    r[0]?.market === '3rd Period Total Goals' && r[0]?.pick === 'Over 0.5' && r[0]?.team === 'game' && r[1]?.market === 'CAR Power Play Goals' && r[1]?.pick === 'Under 0.5' && r[1]?.team === 'CAR' && r[1]?.counts === 'other'
    && r[2]?.market === '2nd Half Total Goals' && r[2]?.pick === 'Under 0.5' && r[3]?.market === '1st inning Total Runs' && r[3]?.pick === 'Under 0.5' && r[4]?.market === '1st inning Total Runs' && r[4]?.pick === 'Over 0.5', r.map(x => x && `${x.market} · ${x.pick}`));
}
{
  // where something already reads the question, its own words stay
  let X = null; try { X = load(['trackPick', 'cur', 'fracLeftRaw', 'goalCurve'], { settings: { minConf: 60 } }, opt); } catch (e) { check('loads (fixtures)', false, String(e)); }
  const F = X && require('./_sgp_fx')(X, 60);
  const run = (m, picks) => { F.lend(X, m); return picks.map(p => { try { return X.trackPick({ confidence: 70, reason: 'r', ...p }, false, m.rec, m.game, m.box); } catch (e) { return { err: String(e) }; } }); };
  if (F) {
    const s = F.moment(F.FX.soccer(), 0.6), [ful, tot, h2] = run(s, [{ market: 'FUL to Score', pick: 'Yes' }, { market: 'TOT to Score', pick: 'No' }, { market: 'Goal in 2nd Half', pick: 'Yes' }]);
    check('soccer: "FUL to Score" · Yes and "TOT to Score" · No keep their own words ("have scored", "still on 0")', /have scored/.test(String(ful && ful.txt)) && /still on 0/.test(String(tot && tot.txt)), [ful && ful.txt, tot && tot.txt]);
    check('…"Goal in 2nd Half" · Yes is followed now (the 2nd half\'s Over 0.5, still to start)', h2 && Number.isFinite(h2.p) && !h2.done && /2nd half/.test(String(h2.txt)), h2 && (h2.txt || h2.err));
    const b = F.moment(F.FX.mlb(), 0.95), [rfi] = run(b, [{ market: 'Run in 1st Inning', pick: 'Yes' }]);
    check('baseball: "Run in 1st Inning" keeps its own words ("no run yet")', /no run yet/.test(String(rfi && rfi.txt)), rfi && rfi.txt);
  }
}

// ============ 2. Kalshi's hockey answers with no stamp of their own ============
(async () => {
  let NOW = Date.UTC(2026, 11, 13, 1, 10, 0); const realNow = Date.now; Date.now = () => NOW;
  const KHOST = 'api.elections.kalshi.com', ID_NHL = 'f1c70000-0000-4000-8000-000000000401', START = new Date(NOW - 3600e3).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const NAMES = ['extTick', 'extState', 'extObs', 'cur', 'view', 'settings', 'kalshiReport', 'KALSHI_UNREAD'];
  const LIST = [{ id: ID_NHL, type: 'hockey_match', title: 'Northport Owls at Stonebridge Bears', start_date: START, details: { league: 'NHL' } }];
  const gmOf = (next, dated) => {
    const fn = req => {
      fn.urls.push(req.url);
      const hd = dated ? `date: ${new Date(NOW).toUTCString()}\r\n` : '';
      const ok = body => req.onload({ status: 200, responseHeaders: hd, responseText: JSON.stringify(body), finalUrl: req.url });
      if (!req.url.includes(KHOST)) { req.onerror({ status: 0 }); return { abort() {} }; }
      if (/\/milestones\?/.test(req.url)) { ok({ cursor: '', milestones: /competition=NHL&/.test(req.url) ? LIST : [] }); return { abort() {} }; }
      const d = next();
      ok({ live_data: { type: 'hockey_match', milestone_id: ID_NHL, details: { status: 'inprogress', widget_status: 'live', provider: 'txodds', live_data_delayed: false, last_event_is_timeout: false, ...d } } });
      return { abort() {} };
    };
    fn.urls = []; return fn;
  };
  const game = { id: 902, sport: 'nhl', status: 'inprogress', period: 3, periodName: '3rd', timeRemainingMinutes: 12, timeRemainingSeconds: 30, awayTeamScore: 1, homeTeamScore: 3, dateTime: START, awayTeam: { key: 'NPT', name: 'Owls' }, homeTeam: { key: 'STB', name: 'Bears' } };
  const names = { a: ['NPT', 'Owls', 'Northport', 'Northport Owls'], h: ['STB', 'Bears', 'Stonebridge', 'Stonebridge Bears'] };
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const play = (dated, stamp) => {
    let left = 750;
    const gm = gmOf(() => ({ period: 3, period_type: 'period', period_remaining_time: mmss(left), away_points: 1, home_points: 3, ...(stamp ? { last_updated_ts: Math.floor(NOW / 1000) - 1 } : {}) }), dated);
    let S = null; try { S = load(NAMES, { settings: { totalsHigh: false, kalshiClock: true } }, { ...opt, gm }); } catch (e) { check('loads (Kalshi)', false, String(e)); return null; }
    Object.assign(S.cur, { key: 'nhl:902', sport: 'nhl', watch: { id: 902, sport: 'nhl' }, gameId: 902, game, gameAt: NOW, data: { sport: 'nhl', label: 'game', names } }); S.view.open = true;
    S.extTick(NOW, () => true);
    for (let i = 0; i < 90; i++) { NOW += 2000; left -= 2; S.extTick(NOW, () => true); }
    const st = S.extState.get('nhl:902')?.srcs.kalshi, ks = S.extObs.kalshi.filter(x => x.key === 'nhl:902');
    return { S, st, ks, now: NOW, rep: S.kalshiReport().join('\n') };
  };
  const a = play(true, false);
  check('an NHL game whose answers have no stamp of their own, each with its Date header: its clock is taken — never let go after KALSHI_UNREAD of them', a && a.st && a.st.phase !== 'none' && a.ks.length >= 10 && a.ks.every(x => x.period === 3), a && [a.st && a.st.phase, a.st && a.st.why, a.ks.length]);
  const steps = a ? a.ks.slice(1).map((x, i) => x.at - a.ks[i].at) : [];
  check('…each sighting dated by its own answer\'s second (2 s apart, as the answers were; the last within 30 s of now, never ahead of it)', a && a.ks.length && steps.every(d => d === 2000) && a.ks[a.ks.length - 1].at <= a.now && a.ks[a.ks.length - 1].at >= a.now - 30000, a && [steps.slice(-3), a.now - a.ks[a.ks.length - 1].at]);
  check('…the 🔧 report says how they were dated, with nothing of Kalshi\'s ("dated by the answer\'s own time (no stamp of its own)"), and no "no time stamp"', a && /dated by the answer's own time \(no stamp of its own\) \d+/.test(a.rep) && !/no time stamp/.test(a.rep), a && a.rep);
  const b = play(false, false);
  check('with no stamp and no Date header either: set aside as before, and the game let go after KALSHI_UNREAD of them ("no time stamp")', b && b.st && b.st.phase === 'none' && !b.ks.length && /no time stamp ×/.test(b.rep), b && [b.st && b.st.phase, b.ks.length, b.rep]);
  const c = play(true, true);
  check('an answer with its own stamp: dated by it, as before — nothing counted as dated by the Date header', c && c.ks.length >= 10 && !(c.st && c.st.byDate) && !/dated by the answer/.test(c.rep), c && [c.ks.length, c.st && c.st.byDate]);
  // review of 1.63.14: answers with no stamp — the first a baseline, a timeout between two answers dates the change, a stamped answer after dated ones
  const playX = (n, det) => {
    let i = 0; const urls = [];
    const gm = req => {
      urls.push(req.url);
      if (!req.url.includes(KHOST)) { req.onerror({ status: 0 }); return { abort() {} }; }
      const ok = (body, dated) => req.onload({ status: 200, responseHeaders: dated ? `date: ${new Date(NOW).toUTCString()}\r\n` : '', responseText: JSON.stringify(body), finalUrl: req.url });
      if (/\/milestones\?/.test(req.url)) { ok({ cursor: '', milestones: /competition=NHL&/.test(req.url) ? LIST : [] }, true); return { abort() {} }; }
      const { d, dated = true } = det(i++);
      ok({ live_data: { type: 'hockey_match', milestone_id: ID_NHL, details: { status: 'inprogress', widget_status: 'live', provider: 'txodds', live_data_delayed: false, last_event_is_timeout: false, period: 3, period_type: 'period', away_points: 1, home_points: 3, ...d } } }, dated);
      return { abort() {} };
    };
    gm.urls = urls;
    let S = null; try { S = load(NAMES, { settings: { totalsHigh: false, kalshiClock: true } }, { ...opt, gm }); } catch (e) { check('loads (Kalshi, review)', false, String(e)); return null; }
    Object.assign(S.cur, { key: 'nhl:902', sport: 'nhl', watch: { id: 902, sport: 'nhl' }, gameId: 902, game, gameAt: NOW, data: { sport: 'nhl', label: 'game', names } }); S.view.open = true;
    const seen = [];
    S.extTick(NOW, () => true); seen.push(S.extObs.kalshi.filter(x => x.key === 'nhl:902').length);
    for (let k = 0; k < n; k++) { NOW += 2000; S.extTick(NOW, () => true); seen.push(S.extObs.kalshi.filter(x => x.key === 'nhl:902').length); }
    return { S, seen, ks: S.extObs.kalshi.filter(x => x.key === 'nhl:902') };
  };
  { // the first answer with no stamp: its value may have sat a while — a baseline, never a sighting
    let left = 700; const r = playX(3, i => ({ d: { period_remaining_time: mmss(i === 0 ? left : (left -= 2)) } }));
    const first = r && r.ks.find(x => x.left === 700);
    check('review: the first answer with no stamp is a baseline (no sighting of its clock, 11:40); the next change is one', r && !first && r.ks.length >= 1, r && [r.seen, r.ks.map(x => x.left)]);
  }
  { // a timeout Kalshi flags between two answers with no stamp: the change dated at it, the stop taken
    let left = 700; const r = playX(6, i => (i < 4 ? { d: { period_remaining_time: mmss(left -= 2) } } : i === 4 ? { d: { period_remaining_time: mmss(left -= 1), last_event_is_timeout: true, last_event_created_ts: Math.floor(NOW / 1000) - 1 } } : { d: { period_remaining_time: mmss(left), last_event_is_timeout: true, last_event_created_ts: Math.floor(NOW / 1000) - 3 } }));
    const stop = r && r.ks.find(x => x.stop);
    check('review: a timeout flagged between two answers with no stamp is taken (a stop sighting, at the timeout\'s second — before the answer)', !!stop && stop.at < NOW - 2000, r && r.ks.map(x => `${x.left}${x.stop ? ' stop' : ''}`));
  }
  { // stamped answers after dated ones: never taken for cached copies (their score — a goal — still read)
    let left = 700; const r = playX(10, i => (i < 5 ? { d: { period_remaining_time: mmss(left -= 2) } } : { d: { period_remaining_time: mmss(left -= 2), home_points: 4, last_updated_ts: Math.floor(NOW / 1000) - 25 } }));
    const hist = r ? (r.S.extState.get('nhl:902')?.srcs.kalshi?.hist || []) : [], last = hist[hist.length - 1];
    check('review: stamped answers coming after dated ones (their stamps older than the last answer\'s Date) are read — the goal in them is in Kalshi\'s score history, not dropped as a cached copy', !!last && last.h === 4, hist.map(x => `${x.a}-${x.h}`));
  }

  Date.now = realNow;
  done();
})();
