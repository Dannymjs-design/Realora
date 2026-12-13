// 1.63.15 — the watch log of Dec 13 2026 (v1.63.13: BOS @ CAR, NHL; BOS @ BKN, NBA; NO @ CAR, NFL):
//   §1 back on the tab at 19:53 of the 3rd, the team box still the one read at 9:40 of the 2nd: "Total Shots On Goal Under 53.5" 99%
//      and "BOS SOG Under 20.5" 95% — 25 shots priced with 20 minutes to come, when 10 minutes of shots were missing (the next box: 33).
//      A count from a box older than BOX_OLD is priced from the box's own moment and says so (boxThen, cur.boxMom).
//   §2 the period rows of that box: "3rd Period CAR Team Total · 1 so far" — the 2nd-period goal since the rows were read credited to the
//      3rd. Rows read in an earlier part, the score on since, say nothing of the part now (rowsBehind) until the next box.
//   §3 Real's "Foul on E. Dëmin" read "Foul on E. D" (STOP_FOUL_ON: a name's letters are any language's).
//   §4 the watch log named a game "away @ home" when its one view was "Waiting for the game…" (wlSee's label).
//   node tests/v16315_unit.js   (FILE=path to run the checks against another build)
const { load, check, done } = require('./_script');
const FILE = process.env.FILE || null, opt = FILE ? { file: FILE } : {};

// ============ the watch log of Dec 13 (BOS @ CAR, BOS @ BKN, NO @ CAR) ============
{
  // back on the tab at 19:53 of the 3rd, the box still the one read at 9:40 of the 2nd (36 minutes before)
  let Q = null; try { Q = load(['trackPick', 'cur', 'boardSig', 'BOX_OLD'], {}, opt); } catch (e) { check('loads (stale box)', false, String(e)); }
  const T = [{ id: 1, key: 'BOS', name: 'Bruins' }, { id: 2, key: 'CAR', name: 'Hurricanes' }];
  const g0 = { id: 77, sport: 'nhl', status: 'inprogress', isClosed: false, period: 2, periodName: '2nd', timeRemainingMinutes: 9, timeRemainingSeconds: 40, awayTeamScore: 1, homeTeamScore: 2, awayTeamId: 1, homeTeamId: 2, awayTeam: T[0], homeTeam: T[1], season: 2026, seasonType: 'regular' };
  const gNow = { ...g0, period: 3, periodName: '3rd', timeRemainingMinutes: 19, timeRemainingSeconds: 53, homeTeamScore: 3 };
  const rec = { sport: 'nhl', live: { away: 1, home: 2, period: '2nd', pnum: 2, clock: '9:40' }, at: Date.now() - 37 * 60e3, names: { a: ['BOS', 'Bruins', 'Boston'], h: ['CAR', 'Hurricanes', 'Carolina'] }, frac: 0.494, fracRaw: 0.494, label: 'BOS @ CAR', pred: { projected_points: { away: 2.4, home: 3.8 }, period_points: [{ period: 'P3', away: 1.0, home: 1.2 }], team_stats: [{ stat: 'Shots on Goal', team: 'BOS', value: 19 }, { stat: 'Shots on Goal', team: 'CAR', value: 34.5 }], winner: { team: 'CAR', win_probability: 79 }, team_picks: [], player_props: [] } };
  const tb = [{ teamId: 1, statValues: [{ label: 'sog', value: '8' }, { label: 'pp%', value: '0' }, { label: 'ppo', value: '1' }] }, { teamId: 2, statValues: [{ label: 'sog', value: '17' }, { label: 'pp%', value: '50' }, { label: 'ppo', value: '2' }] }];
  const per = [{ label: '1st', sequence: 1, awayTeamScore: 1, homeTeamScore: 1 }, { label: '2nd', sequence: 2, awayTeamScore: 0, homeTeamScore: 1 }, { label: '3rd', sequence: 3, awayTeamScore: null, homeTeamScore: null }];
  const lend = (age, game, periods = per) => { const at = Date.now() - age; Object.assign(Q.cur, { key: 'nhl:77', sport: 'nhl', game, livePeriods: periods, liveBox: [], liveTeamBox: tb, boxAt: at, boxMom: { at, key: 'nhl:77', where: Q.boardSig(g0) }, finalBox: null }); };
  const tr = (x, game) => { try { return Q.trackPick({ confidence: 80, reason: 'r', ...x }, false, rec, game, Q.cur.liveBox); } catch (e) { return { err: String(e) }; } };
  const sog = { market: 'Total Shots On Goal (both sides)', pick: 'Under 53.5', team: 'game', counts: 'shots on goal' };
  if (Q) {
    lend(36 * 60e3, gNow); const old = tr(sog, gNow);
    lend(30e3, g0); const atRead = tr(sog, g0);
    check('a team number from a box 36 minutes old, the game 10 minutes on: priced as at the box\'s moment (25 shots with 29:40 to come — as when it was read), never 25 with 20 minutes to come (it read 99%)', old && atRead && Math.abs(old.p - atRead.p) < 0.02 && old.p < 0.8, [old && old.p, atRead && atRead.p, old && (old.txt || old.err)]);
    check('…and it says so ("as Real\'s box had it 36 min ago"), its clock not ticking on the card', old && /as Real's box had it 36 min ago/.test(String(old.txt)) && old.nums && old.nums.ticks === false && /36 min ago/.test(String(old.nums.note)), old && [old.txt, old.nums && old.nums.note]);
    lend(60e3, gNow); const fresh = tr(sog, gNow);
    check('…a box a minute old (the panel reads it every minute): priced at the clock now, as before', fresh && !fresh.boxThen && fresh.p > old.p, [fresh && fresh.p, fresh && fresh.txt]);
    lend(36 * 60e3, gNow); const score = tr({ market: 'Total Goals', pick: 'Under 9.5', team: 'game', counts: 'score' }, gNow);
    check('…the score\'s lines (Real\'s score, pushed as it changes) are never held back', score && !score.boxThen && !/box had it/.test(String(score.txt)), score && score.txt);
    // the period rows of the 2nd, read at 9:40 of it: CAR's goal after it is not the 3rd's
    lend(36 * 60e3, gNow); const p3 = tr({ market: '3rd Period CAR Team Total', pick: 'Under 3.5', team: 'CAR', counts: 'score' }, gNow);
    check('rows read at 9:40 of the 2nd, the score 1-3 now: CAR\'s 3rd-period goals are not "1 so far" (the goal since may be the 2nd\'s) — nothing until the next box', !p3 || !/1 so far/.test(String(p3.txt)), p3 && p3.txt);
    const per3 = [per[0], { ...per[1], homeTeamScore: 2 }, { label: '3rd', sequence: 3, awayTeamScore: 0, homeTeamScore: 0 }];
    lend(10e3, gNow, per3); const p3b = tr({ market: '3rd Period CAR Team Total', pick: 'Under 3.5', team: 'CAR', counts: 'score' }, gNow);
    check('…the next box (the 3rd\'s row in it, the 2nd 0-2): CAR 0 so far in the 3rd, followed', p3b && /0 so far/.test(String(p3b.txt)) && Number.isFinite(p3b.p), p3b && (p3b.txt || p3b.err));
    const per2 = [per[0], per[1], { label: '3rd', sequence: 3, awayTeamScore: null, homeTeamScore: null }];
    lend(10e3, { ...gNow, homeTeamScore: 2 }, per2); const p3c = tr({ market: '3rd Period CAR Team Total', pick: 'Under 3.5', team: 'CAR', counts: 'score' }, { ...gNow, homeTeamScore: 2 });
    check('…rows from the 2nd that hold every goal (1-2, no goal since): the 3rd starts at 1-2, followed', p3c && /0 so far/.test(String(p3c.txt)), p3c && (p3c.txt || p3c.err));
  }
}
{
  // Real's notice "Foul on E. Dëmin" read "Foul on E. D"
  let S = null; try { S = load(['stopOf'], {}, opt); } catch (e) { check('loads (stopOf)', false, String(e)); }
  const lab = t => { try { return S.stopOf(t, 'nba')?.label; } catch (e) { return String(e); } };
  const got = ['Foul on E. Dëmin', 'Foul on Nikola Jokić Free throws', 'Shooting foul on Jonas Valančiūnas', 'Foul on Ömer Yurtseven', 'Foul on E. Dëmin'].map(lab);
  check('a foul notice names the player in any language\'s letters: E. Dëmin, Nikola Jokić (not "Joki"), Jonas Valančiūnas, Ömer Yurtseven (not a bare "Foul"), an accent sent apart', got[0] === 'Foul on E. Dëmin' && got[1] === 'Foul on Nikola Jokić' && got[2] === 'Foul on Jonas Valančiūnas' && got[3] === 'Foul on Ömer Yurtseven' && got[4] === 'Foul on E. Dëmin', got);
  const keep = ['Foul on Tatum. Brown to the line', 'Foul on Luka Doncic Free throws', 'Foul on Shai Gilgeous-Alexander', 'Foul on Freddie Gillespie'].map(lab);
  check('…as before for the rest: "Tatum" (a full stop ends it), "Luka Doncic" (before "Free throws"), a hyphen, "Freddie" (not the word "Free")', keep.join('|') === 'Foul on Tatum|Foul on Luka Doncic|Foul on Shai Gilgeous-Alexander|Foul on Freddie Gillespie', keep);
}
{
  // the watch log's game named "away @ home" when its one view was "Waiting for the game…"
  const store = {};
  let W = null; try { W = load(['wlSee', 'wlIx', 'cur', 'settings', 'view'], { settings: { watchLog: true } }, { ...opt, store }); } catch (e) { check('loads (watch log)', false, String(e)); }
  if (W) {
    Object.assign(W.cur, { key: 'nfl:19650', game: null, preds: {} }); W.view.open = true; W.view.tab = 'team';
    W.wlSee('Waiting for the game… and more words to be long enough', 1e12);
    const lab1 = W.wlIx()['nfl:19650']?.lab;
    Object.assign(W.cur, { game: { id: 19650, status: 'inprogress', awayTeam: { key: 'NO' }, homeTeam: { key: 'CAR' }, awayTeamScore: 3, homeTeamScore: 7, period: 2, periodName: '2nd' } });
    W.wlSee('LIVE · NO 3-7 CAR · 2nd quarter, the panel drawn', 1e12 + 200000);
    const lab2 = W.wlIx()['nfl:19650']?.lab;
    check('the watch log names a game whose sides aren\'t read yet as such ("nfl game · its sides not read yet"), never "away @ home" — and by its sides once a view knows them', lab1 && !/away @ home/.test(lab1) && /sides not read yet/.test(lab1) && lab2 === 'NO @ CAR', [lab1, lab2]);
  }
}

done();
